package br.unitins.tp1.xadrez.e.comerce.resource;

import org.eclipse.microprofile.openapi.annotations.tags.Tag;

import br.unitins.tp1.xadrez.e.comerce.service.AvaliacaoService;
import jakarta.annotation.security.RolesAllowed;
import jakarta.inject.Inject;
import jakarta.ws.rs.DELETE;
import jakarta.ws.rs.DefaultValue;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.QueryParam;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

@Path("/admin/avaliacoes")
@Tag(name = "Admin - Avaliações")
@Produces(MediaType.APPLICATION_JSON)
@RolesAllowed("ADMIN")
public class AvaliacaoAdminResource {

    @Inject
    AvaliacaoService avaliacaoService;

    @GET
    public Response listar(
            @QueryParam("jogoId") Long jogoId,
            @QueryParam("nota") Integer nota,
            @QueryParam("apenasAtivas") Boolean apenasAtivas,
            @QueryParam("page") @DefaultValue("0") int page,
            @QueryParam("size") @DefaultValue("20") int size) {
        return Response.ok(avaliacaoService.listarAdmin(jogoId, nota, apenasAtivas, page, size)).build();
    }

    @DELETE
    @Path("/{id}")
    public Response moderar(@PathParam("id") Long id) {
        avaliacaoService.moderarAdmin(id);
        return Response.noContent().build();
    }
}
