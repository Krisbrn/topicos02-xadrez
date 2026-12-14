package br.unitins.tp1.xadrez.e.comerce.resource;

import java.util.List;
import java.util.Map;

import br.unitins.tp1.xadrez.e.comerce.mapper.ListaDesejosMapper;
import br.unitins.tp1.xadrez.e.comerce.model.JogoXadrez;
import br.unitins.tp1.xadrez.e.comerce.model.ListaDesejos;
import br.unitins.tp1.xadrez.e.comerce.repository.AvaliacaoRepository.JogoAvaliacaoStats;
import br.unitins.tp1.xadrez.e.comerce.service.AvaliacaoService;
import br.unitins.tp1.xadrez.e.comerce.service.ListaDesejosService;
import jakarta.annotation.security.RolesAllowed;
import jakarta.inject.Inject;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.DELETE;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import org.eclipse.microprofile.openapi.annotations.tags.Tag;

@Path("/me/lista-desejos")
@Tag(name = "Me - Lista Desejos")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
@RolesAllowed("CLIENTE")
public class MeListaDesejosResource {

    @Inject
    ListaDesejosService listaDesejosService;

    @Inject
    AvaliacaoService avaliacaoService;

    @GET
    public Response getMyLista() {
        ListaDesejos lista = listaDesejosService.findMyLista();
        List<Long> jogoIds = lista.getJogos() != null
                ? lista.getJogos().stream()
                        .map(JogoXadrez::getId)
                        .filter(id -> id != null)
                        .toList()
                : List.of();
        Map<Long, JogoAvaliacaoStats> stats = avaliacaoService.obterEstatisticasPorJogos(jogoIds);
        return Response.ok(ListaDesejosMapper.toResponseDTO(lista, stats)).build();
    }

    @POST
    @Path("/{jogoId}")
    public Response addItem(@PathParam("jogoId") Long jogoId) {
        listaDesejosService.addItem(jogoId);
        return Response.status(Response.Status.CREATED).build();
    }

    @DELETE
    @Path("/{jogoId}")
    public Response removeItem(@PathParam("jogoId") Long jogoId) {
        listaDesejosService.removeItem(jogoId);
        return Response.noContent().build();
    }
}