package br.unitins.tp1.xadrez.e.comerce.resource;

import java.net.URI;
import java.security.Principal;
import java.util.List;

import org.eclipse.microprofile.config.inject.ConfigProperty;
import org.eclipse.microprofile.jwt.JsonWebToken;
import org.eclipse.microprofile.openapi.annotations.tags.Tag;

import br.unitins.tp1.xadrez.e.comerce.DTO.AuthProvidersResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.AuthSessionResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.AuthUserResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.service.KeycloakAdminService;
import br.unitins.tp1.xadrez.e.comerce.service.UsuarioService;
import io.quarkus.security.Authenticated;
import io.quarkus.security.identity.SecurityIdentity;
import jakarta.annotation.security.PermitAll;
import jakarta.inject.Inject;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

@Path("/auth")
@Tag(name = "Autenticação BFF")
@Produces(MediaType.APPLICATION_JSON)
public class AuthResource {

    private static final String ADMIN_ROLE = "ADMIN";

    @Inject
    SecurityIdentity securityIdentity;

    @Inject
    UsuarioService usuarioService;

    @Inject
    KeycloakAdminService keycloakAdminService;

    @ConfigProperty(name = "app.frontend.url", defaultValue = "http://localhost:4200")
    String frontendUrl;

    @GET
    @Path("/providers")
    @PermitAll
    public Response providers() {
        boolean googleEnabled = keycloakAdminService.isIdentityProviderEnabled("google");
        return Response.ok(new AuthProvidersResponseDTO(googleEnabled)).build();
    }

    @GET
    @Path("/me")
    @PermitAll
    public Response me() {
        if (securityIdentity == null || securityIdentity.isAnonymous()) {
            return Response.ok(AuthSessionResponseDTO.unauthenticated()).build();
        }

        List<String> roles = securityIdentity.getRoles().stream()
                .sorted()
                .toList();

        Principal principal = securityIdentity.getPrincipal();
        String fallbackName = principal != null ? principal.getName() : null;

        String id = fallbackName;
        String username = fallbackName;
        String email = null;
        String nome = fallbackName;

        if (principal instanceof JsonWebToken jwt) {
            id = firstNonBlank(jwt.getSubject(), fallbackName);
            username = firstNonBlank(claimAsString(jwt, "preferred_username"), fallbackName);
            email = claimAsString(jwt, "email");
            String givenName = claimAsString(jwt, "given_name");
            String familyName = claimAsString(jwt, "family_name");
            String composedName = (givenName != null && familyName != null)
                    ? givenName + " " + familyName
                    : givenName;
            nome = firstNonBlank(
                    claimAsString(jwt, "nome"),
                    claimAsString(jwt, "name"),
                    composedName,
                    username,
                    "Usuário");
        }

        AuthUserResponseDTO user = new AuthUserResponseDTO(id, username, email, nome, roles);
        return Response.ok(new AuthSessionResponseDTO(true, user)).build();
    }

    @GET
    @Path("/login")
    @Authenticated
    public Response login() {
        if (securityIdentity != null && securityIdentity.getPrincipal() instanceof JsonWebToken) {
            usuarioService.obterOuCriarUsuarioLocal();
        }

        String baseUrl = frontendUrl.endsWith("/")
                ? frontendUrl.substring(0, frontendUrl.length() - 1)
                : frontendUrl;

        String targetPath = securityIdentity.hasRole(ADMIN_ROLE)
                ? "/admin/pedidos"
                : "/";

        return Response.seeOther(URI.create(baseUrl + targetPath)).build();
    }

    private String claimAsString(JsonWebToken jwt, String claimName) {
        Object value = jwt.getClaim(claimName);
        if (value == null) {
            return null;
        }
        String str = value.toString().trim();
        return str.isEmpty() ? null : str;
    }

    private String firstNonBlank(String... candidates) {
        for (String candidate : candidates) {
            if (candidate != null && !candidate.isBlank()) {
                return candidate;
            }
        }
        return null;
    }
}
