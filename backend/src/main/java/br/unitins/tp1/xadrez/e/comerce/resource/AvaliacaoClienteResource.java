package br.unitins.tp1.xadrez.e.comerce.resource;

import org.eclipse.microprofile.openapi.annotations.tags.Tag;

import br.unitins.tp1.xadrez.e.comerce.service.AvaliacaoService;
import br.unitins.tp1.xadrez.e.comerce.util.ImageResponseUtil;
import jakarta.annotation.security.PermitAll;
import jakarta.inject.Inject;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Request;
import jakarta.ws.rs.core.Response;

@Path("/cliente/avaliacoes")
@Tag(name = "Cliente - Avaliações")
@Produces(MediaType.APPLICATION_JSON)
public class AvaliacaoClienteResource {

    @Inject
    AvaliacaoService avaliacaoService;

    @GET
    @Path("/imagens/{imagemId}")
    @PermitAll
    @Produces({ "image/jpeg", "image/png", "image/webp" })
    public Response downloadImagem(@PathParam("imagemId") Long imagemId, @Context Request request) {
        return ImageResponseUtil.okImmutable(request, avaliacaoService.downloadImagem(imagemId));
    }
}
