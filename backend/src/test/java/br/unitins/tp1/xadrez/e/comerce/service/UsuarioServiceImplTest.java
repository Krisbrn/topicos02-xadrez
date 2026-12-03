package br.unitins.tp1.xadrez.e.comerce.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.reset;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import br.unitins.tp1.xadrez.e.comerce.DTO.UsuarioPerfilUpdateDTO;
import br.unitins.tp1.xadrez.e.comerce.model.Endereco;
import br.unitins.tp1.xadrez.e.comerce.model.Usuario;
import br.unitins.tp1.xadrez.e.comerce.repository.EnderecoRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.UsuarioRepository;
import org.keycloak.representations.idm.UserRepresentation;
import io.quarkus.hibernate.orm.panache.PanacheQuery;
import io.quarkus.test.InjectMock;
import io.quarkus.test.junit.QuarkusTest;
import jakarta.inject.Inject;
import org.eclipse.microprofile.jwt.JsonWebToken;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import jakarta.ws.rs.WebApplicationException;

@QuarkusTest
class UsuarioServiceImplTest {

    @Inject
    UsuarioService usuarioService;

    @InjectMock
    UsuarioRepository usuarioRepository;

    @InjectMock
    EnderecoRepository enderecoRepository;

    @InjectMock
    JsonWebToken jwt;

    @InjectMock
    KeycloakAdminService keycloakAdminService;

    @BeforeEach
    void setUp() {
        reset(usuarioRepository, enderecoRepository, jwt, keycloakAdminService);
    }

    @Test
    void shouldCreateLocalUserWhenItDoesNotExist() {
        when(jwt.getSubject()).thenReturn("kc-user-1");
        when(jwt.getClaim("email")).thenReturn("user@mail.com");
        when(jwt.getClaim("nome")).thenReturn("Usuario Teste");
        when(usuarioRepository.findByKeycloakId("kc-user-1")).thenReturn(null);

        Usuario usuario = usuarioService.obterOuCriarUsuarioLocal();

        assertEquals("kc-user-1", usuario.getKeycloakId());
        assertEquals("user@mail.com", usuario.getEmail());
        assertEquals("Usuario Teste", usuario.getNome());
        assertFalse(usuario.isCadastroCompleto());
    }

    @Test
    void shouldLinkKeycloakIdWhenLocalUserAlreadyExistsByEmail() {
        Usuario existente = new Usuario();
        existente.setId(5L);
        existente.setEmail("cliente@xadrez.com");
        existente.setKeycloakId(null);
        existente.setNome("Cliente Seed");
        existente.setCadastroCompleto(true);

        when(jwt.getSubject()).thenReturn("kc-cliente-99");
        when(jwt.getClaim("email")).thenReturn("cliente@xadrez.com");
        when(usuarioRepository.findByKeycloakId("kc-cliente-99")).thenReturn(null);
        when(usuarioRepository.findByEmail("cliente@xadrez.com")).thenReturn(existente);

        Usuario usuario = usuarioService.obterOuCriarUsuarioLocal();

        assertEquals(5L, usuario.getId());
        assertEquals("kc-cliente-99", usuario.getKeycloakId());
        verify(usuarioRepository, org.mockito.Mockito.never()).persist(org.mockito.ArgumentMatchers.any(Usuario.class));
    }

    @Test
    void shouldUseFullNameFromGoogleClaimsAndNormalizeEmailOnFirstLogin() {
        when(jwt.getSubject()).thenReturn("kc-google-1");
        when(jwt.getClaim("email")).thenReturn("  Samuel.Google@Gmail.COM ");
        when(jwt.getClaim("nome")).thenReturn(null);
        when(jwt.getClaim("name")).thenReturn("Samuel Araújo");
        when(jwt.getClaim("given_name")).thenReturn("Samuel");
        when(jwt.getClaim("family_name")).thenReturn("Araújo");
        when(usuarioRepository.findByKeycloakId("kc-google-1")).thenReturn(null);
        when(usuarioRepository.findByEmail("samuel.google@gmail.com")).thenReturn(null);

        Usuario usuario = usuarioService.obterOuCriarUsuarioLocal();

        assertEquals("kc-google-1", usuario.getKeycloakId());
        assertEquals("samuel.google@gmail.com", usuario.getEmail());
        assertEquals("Samuel Araújo", usuario.getNome());
        assertFalse(usuario.isCadastroCompleto());
    }

    @Test
    void shouldFailWithBadRequestWhenProviderDoesNotSupplyEmailForNewUser() {
        when(jwt.getSubject()).thenReturn("kc-no-email");
        when(jwt.getClaim("email")).thenReturn(null);
        when(usuarioRepository.findByKeycloakId("kc-no-email")).thenReturn(null);

        assertThrows(jakarta.ws.rs.BadRequestException.class, () -> usuarioService.obterOuCriarUsuarioLocal());
    }

    @Test
    void shouldRecoverFromConcurrentDuplicateEmailInsert() {
        Usuario criadoPorOutraThread = new Usuario();
        criadoPorOutraThread.setId(10L);
        criadoPorOutraThread.setEmail("cliente@gmail");
        criadoPorOutraThread.setKeycloakId("kc-race-1");
        criadoPorOutraThread.setNome("Cliente Race");
        criadoPorOutraThread.setCadastroCompleto(false);

        when(jwt.getSubject()).thenReturn("kc-race-1");
        when(jwt.getClaim("email")).thenReturn("cliente@gmail");
        when(jwt.getClaim("nome")).thenReturn("Cliente Race");

        // 1ª busca (tx atual) = null, 2ª busca (dentro da REQUIRES_NEW) = null, 3ª busca (pós-conflito) = criadoPorOutraThread
        when(usuarioRepository.findByKeycloakId("kc-race-1"))
                .thenReturn(null, null, criadoPorOutraThread);
        when(usuarioRepository.findByEmail("cliente@gmail")).thenReturn(null);
        var uniqueEx = new org.hibernate.exception.ConstraintViolationException(
                "duplicate key value violates unique constraint",
                new java.sql.SQLException("duplicate key", "23505"),
                "uk_usuario_email");
        org.mockito.Mockito.doThrow(new jakarta.persistence.PersistenceException(uniqueEx))
                .when(usuarioRepository).persist(org.mockito.ArgumentMatchers.any(Usuario.class));

        @SuppressWarnings("unchecked")
        PanacheQuery<Endereco> query = (PanacheQuery<Endereco>) org.mockito.Mockito.mock(PanacheQuery.class);
        when(enderecoRepository.findByUsuarioId(10L)).thenReturn(query);
        when(query.firstResult()).thenReturn(null);

        Usuario usuario = usuarioService.obterOuCriarUsuarioLocal();

        assertEquals(10L, usuario.getId());
        assertEquals("kc-race-1", usuario.getKeycloakId());
        assertEquals("cliente@gmail", usuario.getEmail());
    }

    @Test
    void shouldNotSwallowDatabaseConnectionFailureWhenCreatingLocalUser() {
        when(jwt.getSubject()).thenReturn("kc-down-1");
        when(jwt.getClaim("email")).thenReturn("down@mail.com");
        when(jwt.getClaim("nome")).thenReturn("Usuario Down");
        when(usuarioRepository.findByKeycloakId("kc-down-1")).thenReturn(null);
        when(usuarioRepository.findByEmail("down@mail.com")).thenReturn(null);

        var connEx = new org.hibernate.exception.JDBCConnectionException(
                "Connection refused", new java.sql.SQLException("refused", "08001"));
        org.mockito.Mockito.doThrow(new jakarta.persistence.PersistenceException(connEx))
                .when(usuarioRepository).persist(org.mockito.ArgumentMatchers.any(Usuario.class));

        assertThrows(RuntimeException.class, () -> usuarioService.obterOuCriarUsuarioLocal());
    }

    @Test
    void shouldNotDeleteKeycloakUserWhenLocalDeleteFailsWithForeignKey() {
        Usuario usuario = new Usuario();
        usuario.setId(99L);
        usuario.setKeycloakId("kc-fk-99");
        when(usuarioRepository.findById(99L)).thenReturn(usuario);

        var fkEx = new org.hibernate.exception.ConstraintViolationException(
                "fk violation", new java.sql.SQLException("fk violation", "23503"), "fk_pedido_usuario");
        org.mockito.Mockito.doThrow(new jakarta.persistence.PersistenceException(fkEx))
                .when(usuarioRepository).flush();

        assertThrows(jakarta.persistence.PersistenceException.class, () -> usuarioService.delete("99"));
        verify(keycloakAdminService, org.mockito.Mockito.never()).deletarUsuario("kc-fk-99");
    }

    @Test
    void shouldNotUpdateKeycloakNameWhenProfileFlushFailsWithUniqueCpf() {
        Usuario usuario = new Usuario();
        usuario.setId(1L);
        usuario.setKeycloakId("kc-user-1");

        when(jwt.getSubject()).thenReturn("kc-user-1");
        when(usuarioRepository.findByKeycloakId("kc-user-1")).thenReturn(usuario);

        @SuppressWarnings("unchecked")
        PanacheQuery<Endereco> query = (PanacheQuery<Endereco>) org.mockito.Mockito.mock(PanacheQuery.class);
        when(enderecoRepository.findByUsuarioId(1L)).thenReturn(query);
        when(query.firstResult()).thenReturn(null);

        var uniqueEx = new org.hibernate.exception.ConstraintViolationException(
                "unique cpf", new java.sql.SQLException("unique cpf", "23505"), "uk_usuario_cpf");
        org.mockito.Mockito.doThrow(new jakarta.persistence.PersistenceException(uniqueEx))
                .when(usuarioRepository).flush();

        UsuarioPerfilUpdateDTO dto = new UsuarioPerfilUpdateDTO("Novo Nome", "12345678900", "62999990000");

        assertThrows(jakarta.persistence.PersistenceException.class, () -> usuarioService.atualizarPerfil(dto));
        verify(keycloakAdminService, org.mockito.Mockito.never()).atualizarNomeUsuario("kc-user-1", "Novo Nome");
    }

    @Test
    void shouldPromoteExistingKeycloakUserWhenLocalUserHasNoKeycloakId() {
        Usuario usuario = new Usuario();
        usuario.setId(1L);
        usuario.setEmail("user@mail.com");
        usuario.setKeycloakId(null);

        when(usuarioRepository.findById(1L)).thenReturn(usuario);

        UserRepresentation keycloakUser = buildKeycloakUser("kc-existing-1", "user@mail.com", "User");
        when(keycloakAdminService.obterUsuarioPorEmail("user@mail.com")).thenReturn(keycloakUser);
        doNothing().when(keycloakAdminService).promoverParaAdmin("kc-existing-1");

        usuarioService.promoteToAdmin("1");

        assertEquals("kc-existing-1", usuario.getKeycloakId());
        verify(keycloakAdminService).promoverParaAdmin("kc-existing-1");
    }

    @Test
    void shouldFailToPromoteWhenKeycloakUserDoesNotExist() {
        Usuario usuario = new Usuario();
        usuario.setId(1L);
        usuario.setEmail("missing@mail.com");
        usuario.setKeycloakId(null);

        when(usuarioRepository.findById(1L)).thenReturn(usuario);
        when(keycloakAdminService.obterUsuarioPorEmail("missing@mail.com")).thenReturn(null);

        jakarta.ws.rs.NotFoundException exception = assertThrows(jakarta.ws.rs.NotFoundException.class,
                () -> usuarioService.promoteToAdmin("1"));

        assertEquals("Usuário Keycloak não encontrado durante a promoção", exception.getMessage());
    }

    @Test
    void shouldUpdateProfileSuccessfully() {
        Usuario usuario = new Usuario();
        usuario.setId(1L);
        usuario.setKeycloakId("kc-user-1");
        usuario.setNome(null);
        usuario.setCpf(null);
        usuario.setTelefone(null);
        usuario.setCadastroCompleto(false);

        when(jwt.getSubject()).thenReturn("kc-user-1");
        when(usuarioRepository.findByKeycloakId("kc-user-1")).thenReturn(usuario);

        @SuppressWarnings("unchecked")
        PanacheQuery<Endereco> query = (PanacheQuery<Endereco>) org.mockito.Mockito.mock(PanacheQuery.class);
        when(enderecoRepository.findByUsuarioId(1L)).thenReturn(query);
        when(query.firstResult()).thenReturn(null);

        UsuarioPerfilUpdateDTO dto = new UsuarioPerfilUpdateDTO(
                "Usuario Teste",
                "12345678900",
                "62999990000");

        Usuario atualizado = usuarioService.atualizarPerfil(dto);

        assertFalse(atualizado.isCadastroCompleto());
        assertEquals("Usuario Teste", atualizado.getNome());
        assertEquals("12345678900", atualizado.getCpf());
        assertEquals("62999990000", atualizado.getTelefone());
    }

    @Test
    void shouldRejectDemotingTheLastAdminWithBadRequest() {
        Usuario usuario = new Usuario();
        usuario.setId(1L);
        usuario.setEmail("admin@mail.com");
        usuario.setKeycloakId("kc-admin-1");

        when(usuarioRepository.findById(1L)).thenReturn(usuario);
        when(keycloakAdminService.countUsersWithRealmRole("ADMIN")).thenReturn(1);

        WebApplicationException exception = assertThrows(WebApplicationException.class, () -> usuarioService.demoteFromAdmin("1"));

        assertEquals(400, exception.getResponse().getStatus());
        assertEquals("Não é possível remover o último administrador", exception.getMessage());
    }

    private UserRepresentation buildKeycloakUser(String id, String email, String firstName) {
        UserRepresentation user = new UserRepresentation();
        user.setId(id);
        user.setEmail(email);
        user.setFirstName(firstName);
        return user;
    }
}
