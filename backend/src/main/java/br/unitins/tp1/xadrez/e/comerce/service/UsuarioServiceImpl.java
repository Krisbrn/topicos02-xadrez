package br.unitins.tp1.xadrez.e.comerce.service;

import java.util.List;
import java.util.stream.Collectors;

import br.unitins.tp1.xadrez.e.comerce.DTO.EnderecoResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.mapper.EnderecoMapper;
import br.unitins.tp1.xadrez.e.comerce.DTO.MeResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.UsuarioPerfilUpdateDTO;
import br.unitins.tp1.xadrez.e.comerce.exception.db.DatabaseErrorCategory;
import br.unitins.tp1.xadrez.e.comerce.exception.db.DatabaseExceptionClassifier;
import br.unitins.tp1.xadrez.e.comerce.model.Usuario;
import br.unitins.tp1.xadrez.e.comerce.repository.EnderecoRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.UsuarioRepository;
import io.quarkus.narayana.jta.QuarkusTransaction;
import io.quarkus.panache.common.Sort;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import jakarta.ws.rs.BadRequestException;
import jakarta.ws.rs.NotFoundException;
import jakarta.ws.rs.WebApplicationException;
import jakarta.ws.rs.core.Response;
import org.eclipse.microprofile.jwt.JsonWebToken;
import org.jboss.logging.Logger;
import org.keycloak.representations.idm.UserRepresentation;

@ApplicationScoped
public class UsuarioServiceImpl implements UsuarioService {

    private static final Logger LOG = Logger.getLogger(UsuarioServiceImpl.class);

    @Inject
    UsuarioRepository repository;

    @Inject
    JsonWebToken jwt;

    @Inject
    EnderecoRepository enderecoRepository;

    @Inject
    KeycloakAdminService keycloakAdminService;

    @Inject
    DatabaseExceptionClassifier databaseExceptionClassifier;

    @Override
    public List<Usuario> findAll() {
        return repository.listAll(Sort.by("id"));
    }

    @Override
    public Usuario findById(Long id) {
        Usuario usuario = repository.findById(id);

        if (usuario == null) {
            throw new NotFoundException("Usuário não encontrado");
        }

        return usuario;
    }

    @Override
    public Usuario findByEmail(String email) {
        Usuario usuario = repository.findByEmail(email);

        if (usuario == null) {
            throw new NotFoundException("Usuário não encontrado");
        }

        return usuario;
    }

    @Override
    public Usuario findByKeycloakId(String keycloakId) {
        Usuario usuario = repository.findByKeycloakId(keycloakId);

        if (usuario == null) {
            throw new NotFoundException("Usuário não encontrado");
        }

        return usuario;
    }

    @Override
    @Transactional
    public Usuario localizarOuCriarPorKeycloak(UserRepresentation keycloakUser) {
        if (keycloakUser == null) {
            return null;
        }

        String keycloakId = keycloakUser.getId();
        String email = keycloakUser.getEmail();
        String nome = extrairNomeKeycloak(keycloakUser);

        Usuario usuario = null;
        if (keycloakId != null && !keycloakId.isBlank()) {
            usuario = repository.findByKeycloakId(keycloakId);
        }

        if (usuario == null && email != null && !email.isBlank()) {
            usuario = repository.findByEmail(email);
        }

        if (email == null || email.isBlank()) {
            return null;
        }

        if (usuario == null) {
            Usuario novoUsuario = new Usuario();
            novoUsuario.setKeycloakId(keycloakId);
            novoUsuario.setEmail(email);
            novoUsuario.setNome(nome != null ? nome : "Usuário");
            novoUsuario.setCadastroCompleto(false);
            repository.persist(novoUsuario);
            repository.flush();
            return novoUsuario;
        }

        if ((usuario.getKeycloakId() == null || usuario.getKeycloakId().isBlank()) && keycloakId != null && !keycloakId.isBlank()) {
            usuario.setKeycloakId(keycloakId);
        }

        if ((usuario.getEmail() == null || usuario.getEmail().isBlank()) && email != null && !email.isBlank()) {
            usuario.setEmail(email);
        }

        if ((usuario.getNome() == null || usuario.getNome().isBlank()) && nome != null && !nome.isBlank()) {
            usuario.setNome(nome);
        }

        return usuario;
    }

    private String extrairNomeKeycloak(UserRepresentation keycloakUser) {
        if (keycloakUser == null) {
            return null;
        }

        if (keycloakUser.getAttributes() != null) {
            List<String> nomeAttr = keycloakUser.getAttributes().get("nome");
            if (nomeAttr != null && !nomeAttr.isEmpty() && nomeAttr.get(0) != null && !nomeAttr.get(0).isBlank()) {
                return nomeAttr.get(0);
            }
        }

        String first = keycloakUser.getFirstName();
        String last = keycloakUser.getLastName();
        if (first != null && !first.isBlank() && last != null && !last.isBlank()) {
            return (first.trim() + " " + last.trim()).trim();
        }
        return first;
    }

    @Override
    @Transactional
    public Usuario obterOuCriarUsuarioLocal() {
        String keycloakId = jwt.getSubject();
        String emailRaw = (String) jwt.getClaim("email");
        String email = (emailRaw != null && !emailRaw.isBlank()) ? emailRaw.trim().toLowerCase() : null;
        String nomeJwt = extrairNomeDoJwt();

        Usuario usuario = localizarLocalPorKeycloakOuEmail(keycloakId, email);
        if (usuario != null) {
            atualizarVinculoECadastroCompleto(usuario, keycloakId, email, nomeJwt);
            return usuario;
        }

        if (email == null || email.isBlank()) {
            throw new BadRequestException("E-mail não informado pelo provedor de autenticação.");
        }

        // Cria o usuário em uma subtransação isolada (REQUIRES_NEW) para que,
        // em caso de requisições concorrentes (ex.: primeiro acesso disparando múltiplos GET /me/*),
        // uma violação de unique constraint (email/keycloak_id) não aborte a transação chamadora.
        Usuario criado = new Usuario();
        criado.setKeycloakId(keycloakId);
        criado.setEmail(email);
        criado.setNome(nomeJwt != null && !nomeJwt.isBlank() ? nomeJwt : "Usuário");
        criado.setCadastroCompleto(false);

        try {
            QuarkusTransaction.requiringNew().run(() -> {
                Usuario existenteNaNovaTx = localizarLocalPorKeycloakOuEmail(keycloakId, email);
                if (existenteNaNovaTx != null) {
                    atualizarVinculoECadastroCompleto(existenteNaNovaTx, keycloakId, email, nomeJwt);
                    return;
                }
                repository.persist(criado);
                repository.flush();
            });
        } catch (RuntimeException ex) {
            if (!isUniqueConstraintViolation(ex)) {
                throw ex;
            }
            LOG.debugf(ex, "Conflito de unicidade concorrente ao criar usuário (%s / %s); recarregando registro existente.",
                    keycloakId, email);
        }

        // Recarrega na transação atual (retornando entidade gerenciada pelo Hibernate)
        Usuario recarregado = localizarLocalPorKeycloakOuEmail(keycloakId, email);
        if (recarregado != null) {
            atualizarVinculoECadastroCompleto(recarregado, keycloakId, email, nomeJwt);
            return recarregado;
        }

        return criado;
    }

    private Usuario localizarLocalPorKeycloakOuEmail(String keycloakId, String email) {
        if (keycloakId != null && !keycloakId.isBlank()) {
            Usuario usuario = repository.findByKeycloakId(keycloakId);
            if (usuario != null) {
                return usuario;
            }
        }
        if (email != null && !email.isBlank()) {
            return repository.findByEmail(email);
        }
        return null;
    }

    private void atualizarVinculoECadastroCompleto(Usuario usuario, String keycloakId, String email, String nomeJwt) {
        boolean alterado = false;

        if ((usuario.getKeycloakId() == null || usuario.getKeycloakId().isBlank())
                && keycloakId != null && !keycloakId.isBlank()) {
            usuario.setKeycloakId(keycloakId);
            alterado = true;
        }

        if ((usuario.getEmail() == null || usuario.getEmail().isBlank())
                && email != null && !email.isBlank()) {
            usuario.setEmail(email);
            alterado = true;
        }

        if ((usuario.getNome() == null || usuario.getNome().isBlank())
                && nomeJwt != null && !nomeJwt.isBlank()) {
            usuario.setNome(nomeJwt);
            alterado = true;
        }

        if (!usuario.isCadastroCompleto() && usuario.getId() != null) {
            boolean temNome = usuario.getNome() != null && !usuario.getNome().isBlank();
            boolean temTelefone = usuario.getTelefone() != null && !usuario.getTelefone().isBlank();
            boolean temCpf = usuario.getCpf() != null && !usuario.getCpf().isBlank();
            boolean temEndereco = enderecoRepository.findByUsuarioId(usuario.getId()).firstResult() != null;

            if (temEndereco && temNome && temTelefone && temCpf) {
                usuario.setCadastroCompleto(true);
                alterado = true;
            }
        }

        if (alterado) {
            repository.flush();
        }
    }

    private boolean isUniqueConstraintViolation(Throwable throwable) {
        return databaseExceptionClassifier.classify(throwable)
                .map(info -> info.category() == DatabaseErrorCategory.UNIQUE_VIOLATION)
                .orElse(false);
    }

    @Override
    @Transactional
    public MeResponseDTO obterMeuPerfil() {
        Usuario usuario = obterOuCriarUsuarioLocal();

        List<EnderecoResponseDTO> enderecos = usuario.getEnderecos()
                .stream()
                .map(EnderecoMapper::toResponseDTO)
                .collect(Collectors.toList());

        String nome = usuario.getNome();
        if (nome == null || nome.isBlank()) {
            nome = extrairNomeDoJwt();
        }

        return new MeResponseDTO(
                usuario.getId(),
                usuario.getEmail(),
                usuario.getKeycloakId(),
                nome,
                usuario.getTelefone(),
                usuario.getCpf(),
                usuario.isCadastroCompleto(),
                enderecos,
                usuario.getDataCadastro());
    }

    @Override
    @Transactional
    public Usuario atualizarPerfil(UsuarioPerfilUpdateDTO dto) {
        Usuario usuario = obterOuCriarUsuarioLocal();

        usuario.setNome(dto.nome());
        usuario.setCpf(dto.cpf());
        usuario.setTelefone(dto.telefone());

        boolean temNome = usuario.getNome() != null && !usuario.getNome().isBlank();
        boolean temTelefone = usuario.getTelefone() != null && !usuario.getTelefone().isBlank();
        boolean temCpf = usuario.getCpf() != null && !usuario.getCpf().isBlank();
        boolean temEndereco = enderecoRepository.findByUsuarioId(usuario.getId()).firstResult() != null;

        usuario.setCadastroCompleto(temNome && temTelefone && temCpf && temEndereco);

        // Força validação de constraints locais (ex.: uk_usuario_cpf) antes de mutar o Keycloak
        repository.flush();

        if (usuario.getKeycloakId() != null && !usuario.getKeycloakId().isBlank()) {
            keycloakAdminService.atualizarNomeUsuario(usuario.getKeycloakId(), dto.nome());
        }

        return usuario;
    }

    @Override
    @Transactional
    public void delete(Long id) {
        delete(String.valueOf(id));
    }

    @Override
    @Transactional
    public void delete(String identificador) {
        Usuario usuario = localizarUsuarioParaAdmin(identificador);

        if (usuario == null) {
            throw new NotFoundException("Usuário não encontrado");
        }

        String keycloakId = usuario.getKeycloakId();

        // Força validação de FKs (ex.: pedidos/endereços vinculados) antes de excluir no Keycloak
        repository.delete(usuario);
        repository.flush();

        if (keycloakId != null) {
            keycloakAdminService.deletarUsuario(keycloakId);
        }
    }

    @Override
    @Transactional
    public void promoteToAdmin(Long id) {
        promoteToAdmin(String.valueOf(id));
    }

    @Override
    @Transactional
    public void promoteToAdmin(String identificador) {
        Usuario usuario = localizarUsuarioParaAdmin(identificador);

        if (usuario == null) {
            throw new NotFoundException("Usuário não encontrado");
        }

        try {
            String kcId = usuario.getKeycloakId();
            if (kcId == null || kcId.isBlank()) {
                if (usuario.getEmail() == null || usuario.getEmail().isBlank()) {
                    throw new WebApplicationException("Email do usuário é obrigatório para buscar no Keycloak", Response.Status.BAD_REQUEST);
                }

                UserRepresentation existingKeycloakUser = keycloakAdminService.obterUsuarioPorEmail(usuario.getEmail());
                if (existingKeycloakUser == null) {
                    throw new jakarta.ws.rs.NotFoundException("Usuário Keycloak não encontrado para promoção");
                }

                kcId = existingKeycloakUser.getId();
                usuario.setKeycloakId(kcId);
            }
            keycloakAdminService.promoverParaAdmin(kcId);
        } catch (jakarta.ws.rs.NotFoundException e) {
            throw new jakarta.ws.rs.NotFoundException("Usuário Keycloak não encontrado durante a promoção");
        } catch (WebApplicationException e) {
            throw e;
        } catch (Exception e) {
            throw new WebApplicationException("Erro ao promover usuário no Keycloak: " + e.getMessage(), Response.Status.INTERNAL_SERVER_ERROR);
        }
    }

    @Override
    @Transactional
    public void demoteFromAdmin(Long id) {
        demoteFromAdmin(String.valueOf(id));
    }

    @Override
    @Transactional
    public void demoteFromAdmin(String identificador) {
        Usuario usuario = localizarUsuarioParaAdmin(identificador);

        if (usuario == null) {
            throw new NotFoundException("Usuário não encontrado");
        }

        String kcId = usuario.getKeycloakId();
        if (kcId == null) {
            return;
        }

        try {
            int admins = keycloakAdminService.countUsersWithRealmRole("ADMIN");
            if (admins <= 1) {
                throw new WebApplicationException("Não é possível remover o último administrador", Response.Status.BAD_REQUEST);
            }
            keycloakAdminService.removerRoleAdmin(kcId);
        } catch (WebApplicationException e) {
            throw e;
        } catch (Exception e) {
            throw new WebApplicationException("Erro ao remover role do usuário no Keycloak", Response.Status.INTERNAL_SERVER_ERROR);
        }
    }

    private Usuario localizarUsuarioParaAdmin(String identificador) {
        if (identificador == null || identificador.isBlank()) {
            return null;
        }

        try {
            Long id = Long.valueOf(identificador);
            Usuario usuarioPorId = repository.findById(id);
            if (usuarioPorId != null) {
                return usuarioPorId;
            }
        } catch (NumberFormatException ignored) {
            // not a local numeric id, keep trying other identifiers
        }

        Usuario usuario = repository.findByKeycloakId(identificador);
        if (usuario != null) {
            return usuario;
        }

        usuario = repository.findByEmail(identificador);
        if (usuario != null) {
            return usuario;
        }

        UserRepresentation keycloakUser = keycloakAdminService.obterUsuario(identificador);
        if (keycloakUser != null) {
            return localizarOuCriarPorKeycloak(keycloakUser);
        }

        return null;
    }

    private String extrairNomeDoJwt() {
        String nome = (String) jwt.getClaim("nome");
        if (nome != null && !nome.isBlank()) {
            return nome.trim();
        }

        nome = (String) jwt.getClaim("name");
        if (nome != null && !nome.isBlank()) {
            return nome.trim();
        }

        String givenName = (String) jwt.getClaim("given_name");
        String familyName = (String) jwt.getClaim("family_name");
        if (givenName != null && !givenName.isBlank()) {
            if (familyName != null && !familyName.isBlank()) {
                return (givenName.trim() + " " + familyName.trim()).trim();
            }
            return givenName.trim();
        }

        String preferred = (String) jwt.getClaim("preferred_username");
        return preferred != null ? preferred.trim() : null;
    }
}
