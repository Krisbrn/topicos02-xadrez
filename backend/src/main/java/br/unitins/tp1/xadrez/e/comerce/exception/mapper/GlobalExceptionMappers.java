package br.unitins.tp1.xadrez.e.comerce.exception.mapper;

import java.sql.SQLException;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.jboss.logging.Logger;
import org.jboss.resteasy.reactive.RestResponse;
import org.jboss.resteasy.reactive.server.ServerExceptionMapper;

import br.unitins.tp1.xadrez.e.comerce.exception.FieldError;
import br.unitins.tp1.xadrez.e.comerce.exception.ProblemDetails;
import br.unitins.tp1.xadrez.e.comerce.exception.ProblemType;
import br.unitins.tp1.xadrez.e.comerce.exception.db.ConstraintMessageRegistry;
import br.unitins.tp1.xadrez.e.comerce.exception.db.DatabaseErrorInfo;
import br.unitins.tp1.xadrez.e.comerce.exception.db.DatabaseExceptionClassifier;
import io.quarkus.arc.ArcUndeclaredThrowableException;
import io.quarkus.narayana.jta.QuarkusTransactionException;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.persistence.PersistenceException;
import jakarta.transaction.RollbackException;
import jakarta.validation.ConstraintViolationException;
import jakarta.ws.rs.BadRequestException;
import jakarta.ws.rs.NotFoundException;
import jakarta.ws.rs.Priorities;
import jakarta.ws.rs.WebApplicationException;
import jakarta.ws.rs.core.HttpHeaders;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.core.UriInfo;

@ApplicationScoped
public class GlobalExceptionMappers {

    private static final Logger LOG = Logger.getLogger(GlobalExceptionMappers.class);

    @Inject
    DatabaseExceptionClassifier dbClassifier;

    @Inject
    ConstraintMessageRegistry constraintMessages;

    // 1. Bean Validation (HTTP 422)
    @ServerExceptionMapper
    public RestResponse<ProblemDetails> mapValidation(ConstraintViolationException ex, UriInfo uriInfo) {
        List<FieldError> fieldErrors = ex.getConstraintViolations().stream()
                .map(v -> new FieldError(fieldFromPath(v.getPropertyPath().toString()), v.getMessage()))
                .distinct()
                .toList();

        return buildResponse(
                422,
                ProblemType.VALIDATION_ERROR,
                "Um ou mais campos não passaram na validação.",
                uriInfo,
                null,
                fieldErrors,
                null);
    }

    // 2. NotFoundException (HTTP 404)
    @ServerExceptionMapper
    public RestResponse<ProblemDetails> mapNotFound(NotFoundException ex, UriInfo uriInfo) {
        return buildResponse(
                Response.Status.NOT_FOUND.getStatusCode(),
                ProblemType.NOT_FOUND,
                hasText(ex.getMessage()) ? ex.getMessage() : "Recurso não encontrado.",
                uriInfo,
                null,
                null,
                null);
    }

    // 3. BadRequestException (HTTP 400)
    @ServerExceptionMapper
    public RestResponse<ProblemDetails> mapBadRequest(BadRequestException ex, UriInfo uriInfo) {
        return buildResponse(
                Response.Status.BAD_REQUEST.getStatusCode(),
                ProblemType.BAD_REQUEST,
                hasText(ex.getMessage()) ? ex.getMessage() : "Requisição inválida.",
                uriInfo,
                null,
                null,
                null);
    }

    // 4. WebApplicationException (preserva redirecionamentos < 400 e serializa RFC 7807 para >= 400)
    @ServerExceptionMapper
    public Response mapWebApplication(WebApplicationException ex, UriInfo uriInfo) {
        Response original = ex.getResponse();
        int statusCode = original != null ? original.getStatus() : 500;

        // Não sobrescreve redirecionamentos (3xx) ou respostas de sucesso
        if (original != null && statusCode < 400) {
            return original;
        }

        String errorId = statusCode >= 500 ? UUID.randomUUID().toString() : null;
        if (statusCode >= 500) {
            LOG.errorf(ex, "[errorId=%s] Erro HTTP %d em %s", errorId, statusCode, safePath(uriInfo));
        }

        ProblemType type = switch (statusCode) {
            case 400 -> ProblemType.BAD_REQUEST;
            case 401 -> ProblemType.UNAUTHORIZED;
            case 403 -> ProblemType.FORBIDDEN;
            case 404 -> ProblemType.NOT_FOUND;
            case 409 -> ProblemType.CONFLICT;
            case 412 -> ProblemType.PRECONDITION_FAILED;
            case 503 -> ProblemType.SERVICE_UNAVAILABLE;
            default -> statusCode >= 500 ? ProblemType.INTERNAL_ERROR : ProblemType.BAD_REQUEST;
        };

        String detail = (statusCode >= 500 && statusCode != 503)
                ? "Ocorreu um erro interno ao processar a solicitação."
                : (hasText(ex.getMessage()) ? ex.getMessage() : type.getTitle());

        ProblemDetails problem = ProblemDetails.of(type, statusCode, detail, safePath(uriInfo), errorId, null);
        Response.ResponseBuilder builder = Response.status(statusCode)
                .header(HttpHeaders.CONTENT_TYPE, ProblemDetails.MEDIA_TYPE)
                .entity(problem);

        if (statusCode == 503) {
            builder.header(HttpHeaders.RETRY_AFTER, "5");
        }

        return builder.build();
    }

    // 5. Exceções de Persistência, JDBC e Commit de Transação (JTA / ArC / QuarkusTransaction)
    @ServerExceptionMapper
    public RestResponse<ProblemDetails> mapPersistence(PersistenceException ex, UriInfo uriInfo) {
        return handleDatabaseOrUnexpected(ex, uriInfo);
    }

    @ServerExceptionMapper
    public RestResponse<ProblemDetails> mapRollback(RollbackException ex, UriInfo uriInfo) {
        return handleDatabaseOrUnexpected(ex, uriInfo);
    }

    @ServerExceptionMapper
    public RestResponse<ProblemDetails> mapArcTransactionWrapper(ArcUndeclaredThrowableException ex, UriInfo uriInfo) {
        return handleDatabaseOrUnexpected(ex, uriInfo);
    }

    @ServerExceptionMapper
    public RestResponse<ProblemDetails> mapQuarkusTransaction(QuarkusTransactionException ex, UriInfo uriInfo) {
        return handleDatabaseOrUnexpected(ex, uriInfo);
    }

    @ServerExceptionMapper
    public RestResponse<ProblemDetails> mapSqlException(SQLException ex, UriInfo uriInfo) {
        return handleDatabaseOrUnexpected(ex, uriInfo);
    }

    // 6. Fallback global (nunca vazar stack trace ou SQL ao cliente)
    @ServerExceptionMapper(priority = Priorities.USER + 100)
    public RestResponse<ProblemDetails> mapFallback(Throwable ex, UriInfo uriInfo) {
        return handleDatabaseOrUnexpected(ex, uriInfo);
    }

    private RestResponse<ProblemDetails> handleDatabaseOrUnexpected(Throwable ex, UriInfo uriInfo) {
        Optional<DatabaseErrorInfo> classified = dbClassifier.classify(ex);
        if (classified.isEmpty()) {
            return buildInternalError(ex, uriInfo);
        }

        DatabaseErrorInfo info = classified.get();
        String errorId = UUID.randomUUID().toString();
        String path = safePath(uriInfo);

        return switch (info.category()) {
            case UNIQUE_VIOLATION -> {
                LOG.warnf("[errorId=%s] Violação UNIQUE (constraint=%s, sqlState=%s) em %s",
                        errorId, info.constraintName(), info.sqlState(), path);
                var feedback = constraintMessages.resolve(info.constraintName());
                String detail = feedback.map(ConstraintMessageRegistry.ConstraintFeedback::message)
                        .orElse("Já existe um registro cadastrado com os dados informados.");
                List<FieldError> fieldErrors = feedback
                        .filter(f -> hasText(f.field()))
                        .map(f -> List.of(new FieldError(f.field(), f.message())))
                        .orElse(null);
                yield buildResponse(Response.Status.CONFLICT.getStatusCode(), ProblemType.DB_UNIQUE_VIOLATION,
                        detail, uriInfo, errorId, fieldErrors, null);
            }
            case FOREIGN_KEY_VIOLATION -> {
                LOG.warnf("[errorId=%s] Violação FK (constraint=%s, sqlState=%s) em %s",
                        errorId, info.constraintName(), info.sqlState(), path);
                String detail = constraintMessages.resolve(info.constraintName())
                        .map(ConstraintMessageRegistry.ConstraintFeedback::message)
                        .orElse("Não foi possível concluir a operação pois existem registros vinculados.");
                yield buildResponse(Response.Status.CONFLICT.getStatusCode(), ProblemType.DB_FOREIGN_KEY_VIOLATION,
                        detail, uriInfo, errorId, null, null);
            }
            case NOT_NULL_VIOLATION, CHECK_VIOLATION, DATA_EXCEPTION, DATA_INTEGRITY_GENERIC -> {
                LOG.warnf(ex, "[errorId=%s] Violação de integridade/dados (cat=%s, sqlState=%s) em %s",
                        errorId, info.category(), info.sqlState(), path);
                List<FieldError> fieldErrors = hasText(info.propertyName())
                        ? List.of(new FieldError(info.propertyName(), "Campo obrigatório."))
                        : null;
                yield buildResponse(422, ProblemType.DB_DATA_INTEGRITY,
                        "Os dados enviados violam restrições de integridade ou tamanho máximo permitido.",
                        uriInfo, errorId, fieldErrors, null);
            }
            case OPTIMISTIC_LOCK, LOCK_CONFLICT -> {
                LOG.warnf(ex, "[errorId=%s] Conflito de concorrência/lock (%s) em %s",
                        errorId, info.category(), path);
                yield buildResponse(Response.Status.CONFLICT.getStatusCode(), ProblemType.DB_OPTIMISTIC_LOCK,
                        "Este recurso foi modificado simultaneamente por outra operação. Atualize os dados e tente novamente.",
                        uriInfo, errorId, null, null);
            }
            case ENTITY_NOT_FOUND -> buildResponse(
                    Response.Status.NOT_FOUND.getStatusCode(),
                    ProblemType.NOT_FOUND,
                    "Recurso não encontrado.",
                    uriInfo,
                    null,
                    null,
                    null);
            case UNAVAILABLE -> {
                LOG.errorf(ex, "[errorId=%s] Banco de dados indisponível (sqlState=%s) em %s",
                        errorId, info.sqlState(), path);
                yield buildResponse(Response.Status.SERVICE_UNAVAILABLE.getStatusCode(), ProblemType.DB_UNAVAILABLE,
                        "O serviço de dados está temporariamente indisponível. Tente novamente em instantes.",
                        uriInfo, errorId, null, "5");
            }
            case TIMEOUT -> {
                LOG.errorf(ex, "[errorId=%s] Timeout de banco de dados (sqlState=%s) em %s",
                        errorId, info.sqlState(), path);
                yield buildResponse(Response.Status.GATEWAY_TIMEOUT.getStatusCode(), ProblemType.DB_TIMEOUT,
                        "A operação excedeu o tempo limite de resposta. Tente novamente.",
                        uriInfo, errorId, null, "5");
            }
        };
    }

    private RestResponse<ProblemDetails> buildInternalError(Throwable ex, UriInfo uriInfo) {
        String errorId = UUID.randomUUID().toString();
        LOG.errorf(ex, "[errorId=%s] Erro interno não tratado em %s", errorId, safePath(uriInfo));
        return buildResponse(
                Response.Status.INTERNAL_SERVER_ERROR.getStatusCode(),
                ProblemType.INTERNAL_ERROR,
                "Ocorreu um erro interno inesperado. Informe o código de rastreio ao suporte se o problema persistir.",
                uriInfo,
                errorId,
                null,
                null);
    }

    private RestResponse<ProblemDetails> buildResponse(
            int statusCode,
            ProblemType problemType,
            String detail,
            UriInfo uriInfo,
            String errorId,
            List<FieldError> errors,
            String retryAfterSeconds) {

        ProblemDetails problem = ProblemDetails.of(problemType, statusCode, detail, safePath(uriInfo), errorId, errors);

        RestResponse.ResponseBuilder<ProblemDetails> builder = RestResponse.ResponseBuilder
                .<ProblemDetails>create(statusCode)
                .entity(problem)
                .header(HttpHeaders.CONTENT_TYPE, ProblemDetails.MEDIA_TYPE);

        if (retryAfterSeconds != null) {
            builder.header(HttpHeaders.RETRY_AFTER, retryAfterSeconds);
        }

        return builder.build();
    }

    private String safePath(UriInfo uriInfo) {
        if (uriInfo == null || uriInfo.getRequestUri() == null) {
            return "/";
        }
        return uriInfo.getRequestUri().getPath();
    }

    private boolean hasText(String value) {
        return value != null && !value.isBlank();
    }

    private String fieldFromPath(String propertyPath) {
        int index = propertyPath.lastIndexOf('.');
        return index >= 0 ? propertyPath.substring(index + 1) : propertyPath;
    }
}
