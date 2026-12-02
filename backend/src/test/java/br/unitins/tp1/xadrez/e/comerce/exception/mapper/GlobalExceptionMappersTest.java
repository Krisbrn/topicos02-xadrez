package br.unitins.tp1.xadrez.e.comerce.exception.mapper;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.net.URI;
import java.sql.SQLException;
import java.util.Set;

import org.hibernate.PropertyValueException;
import org.hibernate.exception.ConstraintViolationException;
import org.hibernate.exception.JDBCConnectionException;
import org.jboss.resteasy.reactive.RestResponse;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import br.unitins.tp1.xadrez.e.comerce.exception.ProblemDetails;
import br.unitins.tp1.xadrez.e.comerce.exception.ProblemType;
import br.unitins.tp1.xadrez.e.comerce.exception.db.ConstraintMessageRegistry;
import br.unitins.tp1.xadrez.e.comerce.exception.db.DatabaseExceptionClassifier;
import jakarta.persistence.OptimisticLockException;
import jakarta.persistence.PersistenceException;
import jakarta.persistence.QueryTimeoutException;
import jakarta.transaction.RollbackException;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.Path;
import jakarta.ws.rs.BadRequestException;
import jakarta.ws.rs.NotFoundException;
import jakarta.ws.rs.WebApplicationException;
import jakarta.ws.rs.core.HttpHeaders;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.core.UriInfo;

class GlobalExceptionMappersTest {

    private GlobalExceptionMappers mappers;
    private UriInfo uriInfo;

    @BeforeEach
    void setUp() {
        mappers = new GlobalExceptionMappers();
        mappers.dbClassifier = new DatabaseExceptionClassifier();
        mappers.constraintMessages = new ConstraintMessageRegistry();

        uriInfo = mock(UriInfo.class);
        when(uriInfo.getRequestUri()).thenReturn(URI.create("http://localhost:8080/admin/cupom"));
    }

    @Test
    void shouldMapValidationAndDeduplicateIdenticalFieldErrors() {
        ConstraintViolation<?> v1 = mockViolation("create.dto.nome", "não pode estar em branco");
        ConstraintViolation<?> v2 = mockViolation("create.dto.nome", "não pode estar em branco");

        var ex = new jakarta.validation.ConstraintViolationException(Set.of(v1, v2));
        RestResponse<ProblemDetails> response = mappers.mapValidation(ex, uriInfo);

        assertEquals(422, response.getStatus());
        assertEquals(ProblemDetails.MEDIA_TYPE, response.getHeaderString(HttpHeaders.CONTENT_TYPE));
        ProblemDetails body = response.getEntity();
        assertEquals("Validation Error", body.title());
        assertEquals("Um ou mais campos não passaram na validação.", body.detail());
        assertEquals("/admin/cupom", body.instance());
        assertEquals(1, body.errors().size());
        assertEquals("nome", body.errors().get(0).field());
    }

    @Test
    void shouldMapNotFoundAndBadRequestKeepingExistingContract() {
        RestResponse<ProblemDetails> notFound = mappers.mapNotFound(new NotFoundException("Cupom não encontrado"), uriInfo);
        assertEquals(404, notFound.getStatus());
        assertEquals("Not Found", notFound.getEntity().title());
        assertEquals("Cupom não encontrado", notFound.getEntity().detail());

        RestResponse<ProblemDetails> badReq = mappers.mapBadRequest(new BadRequestException("Cupom expirado"), uriInfo);
        assertEquals(400, badReq.getStatus());
        assertEquals("Bad Request", badReq.getEntity().title());
        assertEquals("Cupom expirado", badReq.getEntity().detail());
    }

    @Test
    void shouldMapWebApplicationExceptionWithBodyAndPreserveRedirects() {
        WebApplicationException unavailable = new WebApplicationException(
                "Serviço de carrinho temporariamente indisponível.",
                Response.Status.SERVICE_UNAVAILABLE);

        Response resp503 = mappers.mapWebApplication(unavailable, uriInfo);
        assertEquals(503, resp503.getStatus());
        assertEquals(ProblemDetails.MEDIA_TYPE, resp503.getHeaderString(HttpHeaders.CONTENT_TYPE));
        assertEquals("5", resp503.getHeaderString(HttpHeaders.RETRY_AFTER));
        ProblemDetails body = (ProblemDetails) resp503.getEntity();
        assertEquals("Serviço de carrinho temporariamente indisponível.", body.detail());
        assertEquals(ProblemType.SERVICE_UNAVAILABLE.getCode(), body.code());
        assertNotNull(body.errorId());

        Response redirect = Response.seeOther(URI.create("http://localhost:4200/")).build();
        Response passThrough = mappers.mapWebApplication(new WebApplicationException(redirect), uriInfo);
        assertEquals(303, passThrough.getStatus());
    }

    @Test
    void shouldMapUniqueViolationWrappedInRollbackTo409WithFieldError() {
        SQLException sqlEx = new SQLException("duplicate key", "23505");
        ConstraintViolationException cve = new ConstraintViolationException("insert failed", sqlEx, "uk_cupom_codigo");
        RollbackException rollback = new RollbackException("rollback");
        rollback.initCause(new PersistenceException(cve));

        RestResponse<ProblemDetails> response = mappers.mapRollback(rollback, uriInfo);

        assertEquals(409, response.getStatus());
        assertEquals(ProblemDetails.MEDIA_TYPE, response.getHeaderString(HttpHeaders.CONTENT_TYPE));
        ProblemDetails body = response.getEntity();
        assertEquals(ProblemType.DB_UNIQUE_VIOLATION.getCode(), body.code());
        assertEquals("Já existe um cupom cadastrado com este código.", body.detail());
        assertNotNull(body.errorId());
        assertEquals(1, body.errors().size());
        assertEquals("codigo", body.errors().get(0).field());
    }

    @Test
    void shouldMapForeignKeyViolationTo409WithFriendlyMessage() {
        SQLException sqlEx = new SQLException("fk violation", "23503");
        ConstraintViolationException cve = new ConstraintViolationException("delete failed", sqlEx, "fk_pedido_usuario");

        RestResponse<ProblemDetails> response = mappers.mapPersistence(new PersistenceException(cve), uriInfo);

        assertEquals(409, response.getStatus());
        assertEquals(ProblemType.DB_FOREIGN_KEY_VIOLATION.getCode(), response.getEntity().code());
        assertTrue(response.getEntity().detail().contains("pedidos vinculados"));
        assertNull(response.getEntity().errors());
    }

    @Test
    void shouldMapPropertyValueExceptionTo422WithField() {
        PropertyValueException pve = new PropertyValueException("not-null", "CupomDesconto", "tipo");

        RestResponse<ProblemDetails> response = mappers.mapPersistence(new PersistenceException(pve), uriInfo);

        assertEquals(422, response.getStatus());
        assertEquals(ProblemType.DB_DATA_INTEGRITY.getCode(), response.getEntity().code());
        assertEquals("tipo", response.getEntity().errors().get(0).field());
    }

    @Test
    void shouldMapOptimisticLockTo409() {
        RestResponse<ProblemDetails> response = mappers.mapPersistence(new OptimisticLockException("stale"), uriInfo);

        assertEquals(409, response.getStatus());
        assertEquals(ProblemType.DB_OPTIMISTIC_LOCK.getCode(), response.getEntity().code());
    }

    @Test
    void shouldMapDatabaseUnavailableTo503WithRetryAfter() {
        JDBCConnectionException connEx = new JDBCConnectionException("Connection refused", new SQLException("refused", "08001"));

        RestResponse<ProblemDetails> response = mappers.mapPersistence(new PersistenceException(connEx), uriInfo);

        assertEquals(503, response.getStatus());
        assertEquals("5", response.getHeaderString(HttpHeaders.RETRY_AFTER));
        assertEquals(ProblemType.DB_UNAVAILABLE.getCode(), response.getEntity().code());
        assertFalse(response.getEntity().detail().contains("Connection refused"));
    }

    @Test
    void shouldMapQueryTimeoutTo504WithRetryAfter() {
        RestResponse<ProblemDetails> response = mappers.mapPersistence(new QueryTimeoutException("timeout"), uriInfo);

        assertEquals(504, response.getStatus());
        assertEquals("5", response.getHeaderString(HttpHeaders.RETRY_AFTER));
        assertEquals(ProblemType.DB_TIMEOUT.getCode(), response.getEntity().code());
    }

    @Test
    void shouldSanitizeUnexpectedInternalErrorWithoutLeakingSqlOrStackTrace() {
        RuntimeException sensitive = new RuntimeException(
                "org.hibernate.SQLGrammarException: SELECT * FROM usuario WHERE cpf = '123'");

        RestResponse<ProblemDetails> response = mappers.mapFallback(sensitive, uriInfo);

        assertEquals(500, response.getStatus());
        ProblemDetails body = response.getEntity();
        assertEquals(ProblemType.INTERNAL_ERROR.getCode(), body.code());
        assertNotNull(body.errorId());
        assertFalse(body.detail().contains("SELECT"));
        assertFalse(body.detail().contains("usuario"));
        assertFalse(body.detail().contains("hibernate"));
    }

    @SuppressWarnings("unchecked")
    private ConstraintViolation<Object> mockViolation(String pathStr, String message) {
        ConstraintViolation<Object> violation = mock(ConstraintViolation.class);
        Path path = mock(Path.class);
        when(path.toString()).thenReturn(pathStr);
        when(violation.getPropertyPath()).thenReturn(path);
        when(violation.getMessage()).thenReturn(message);
        return violation;
    }
}
