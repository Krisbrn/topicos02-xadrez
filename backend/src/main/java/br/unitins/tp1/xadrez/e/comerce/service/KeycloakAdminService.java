package br.unitins.tp1.xadrez.e.comerce.service;

import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.ws.rs.NotFoundException;
import jakarta.ws.rs.WebApplicationException;
import jakarta.ws.rs.core.Response;

import org.eclipse.microprofile.config.inject.ConfigProperty;
import org.jboss.logging.Logger;
import org.keycloak.admin.client.Keycloak;
import org.keycloak.representations.idm.IdentityProviderRepresentation;
import org.keycloak.representations.idm.RoleRepresentation;
import org.keycloak.representations.idm.UserRepresentation;

@ApplicationScoped
public class KeycloakAdminService {

    private static final Logger LOG = Logger.getLogger(KeycloakAdminService.class);
    private static final String ADMIN_ROLE_NAME = "ADMIN";
    private static final long IDP_POSITIVE_CACHE_TTL_SECONDS = 30L;
    private static final long IDP_NEGATIVE_CACHE_TTL_SECONDS = 5L;

    private record CachedProviderStatus(boolean enabled, Instant expiresAt) {
    }

    private final Map<String, CachedProviderStatus> idpStatusCache = new ConcurrentHashMap<>();

    @Inject
    Keycloak keycloak;

    @ConfigProperty(name = "quarkus.keycloak.admin-client.realm")
    String realm;

    public void deletarUsuario(String keycloakUserId) {
        if (keycloakUserId == null || keycloakUserId.isBlank()) {
            return;
        }

        try (Response response = keycloak.realm(realm).users().delete(keycloakUserId)) {
            if (response.getStatus() != Response.Status.NO_CONTENT.getStatusCode()) {
                throw new WebApplicationException(
                        "Não foi possível remover usuário no Keycloak",
                        response.getStatus());
            }
        }
    }

    public void promoverParaAdmin(String keycloakUserId) {
        if (keycloakUserId == null || keycloakUserId.isBlank()) {
            return;
        }

        RoleRepresentation adminRole = keycloak.realm(realm).roles().get(ADMIN_ROLE_NAME).toRepresentation();
        keycloak.realm(realm).users().get(keycloakUserId).roles().realmLevel().add(List.of(adminRole));
    }

    public void removerRoleAdmin(String keycloakUserId) {
        if (keycloakUserId == null || keycloakUserId.isBlank()) {
            return;
        }

        RoleRepresentation adminRole = keycloak.realm(realm).roles().get(ADMIN_ROLE_NAME).toRepresentation();
        keycloak.realm(realm).users().get(keycloakUserId).roles().realmLevel().remove(List.of(adminRole));
    }

    public UserRepresentation obterUsuario(String keycloakUserId) {
        if (keycloakUserId == null || keycloakUserId.isBlank()) {
            return null;
        }

        try {
            return keycloak.realm(realm).users().get(keycloakUserId).toRepresentation();
        } catch (NotFoundException e) {
            return null;
        }
    }

    public UserRepresentation obterUsuarioPorEmail(String email) {
        if (email == null || email.isBlank()) {
            return null;
        }

        List<UserRepresentation> users = keycloak.realm(realm).users().searchByEmail(email, true);
        if (users == null || users.isEmpty()) {
            users = keycloak.realm(realm).users().search(null, null, null, email, 0, 1);
        }

        if (users == null || users.isEmpty()) {
            return null;
        }

        return users.stream()
                .filter(user -> user.getEmail() != null && user.getEmail().equalsIgnoreCase(email))
                .findFirst()
                .orElse(users.get(0));
    }

    public List<UserRepresentation> listarUsuarios() {
        return keycloak.realm(realm).users().list();
    }

    public void atualizarNomeUsuario(String keycloakUserId, String nome) {
        if (keycloakUserId == null || keycloakUserId.isBlank() || nome == null || nome.isBlank()) {
            return;
        }

        UserRepresentation existingUser = keycloak.realm(realm).users().get(keycloakUserId).toRepresentation();
        if (existingUser == null) {
            return;
        }

        Map<String, List<String>> attributes = existingUser.getAttributes();
        if (attributes == null) {
            attributes = new HashMap<>();
        }
        attributes.put("nome", List.of(nome));
        existingUser.setAttributes(attributes);

        keycloak.realm(realm).users().get(keycloakUserId).update(existingUser);
    }

    public int countUsersWithRealmRole(String roleName) {
        var roleResource = keycloak.realm(realm).roles().get(roleName);
        List<UserRepresentation> users = roleResource.getUserMembers();
        return users != null ? users.size() : 0;
    }

    public boolean isIdentityProviderEnabled(String alias) {
        if (alias == null || alias.isBlank()) {
            return false;
        }

        String normalizedAlias = alias.trim().toLowerCase();
        Instant now = Instant.now();
        CachedProviderStatus cached = idpStatusCache.get(normalizedAlias);
        if (cached != null && now.isBefore(cached.expiresAt())) {
            return cached.enabled();
        }

        boolean enabled = queryIdentityProviderEnabled(normalizedAlias);
        long ttl = enabled ? IDP_POSITIVE_CACHE_TTL_SECONDS : IDP_NEGATIVE_CACHE_TTL_SECONDS;
        idpStatusCache.put(normalizedAlias, new CachedProviderStatus(enabled, now.plusSeconds(ttl)));
        return enabled;
    }

    private boolean queryIdentityProviderEnabled(String alias) {
        try {
            IdentityProviderRepresentation rep = keycloak.realm(realm)
                    .identityProviders()
                    .get(alias)
                    .toRepresentation();
            if (rep == null || !rep.isEnabled()) {
                return false;
            }
            Map<String, String> config = rep.getConfig();
            if (config == null) {
                return false;
            }
            String clientId = config.get("clientId");
            return clientId != null
                    && !clientId.isBlank()
                    && !clientId.startsWith("__")
                    && !clientId.endsWith("__");
        } catch (NotFoundException e) {
            return false;
        } catch (RuntimeException e) {
            LOG.debugf(e, "Não foi possível consultar o status do Identity Provider '%s' no Keycloak.", alias);
            return false;
        }
    }
}
