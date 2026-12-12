package br.unitins.tp1.xadrez.e.comerce.resource;

import java.util.List;
import java.util.Map;

import org.eclipse.microprofile.openapi.annotations.tags.Tag;

import br.unitins.tp1.xadrez.e.comerce.DTO.JogoXadrezClienteResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.TemaClienteResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.mapper.JogoXadrezMapper;
import br.unitins.tp1.xadrez.e.comerce.mapper.TemaMapper;
import br.unitins.tp1.xadrez.e.comerce.model.JogoXadrez;
import br.unitins.tp1.xadrez.e.comerce.model.Tema;
import br.unitins.tp1.xadrez.e.comerce.repository.AvaliacaoRepository.JogoAvaliacaoStats;
import br.unitins.tp1.xadrez.e.comerce.service.AvaliacaoService;
import br.unitins.tp1.xadrez.e.comerce.service.JogoXadrezService;
import br.unitins.tp1.xadrez.e.comerce.service.TemaService;
import br.unitins.tp1.xadrez.e.comerce.util.ImageResponseUtil;
import jakarta.annotation.security.PermitAll;
import jakarta.inject.Inject;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.QueryParam;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Request;
import jakarta.ws.rs.core.Response;

@Path("/cliente/tema")
@Tag(name = "Cliente - Tema")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class TemaClienteResource {

    @Inject
    TemaService temaService;

    @Inject
    JogoXadrezService jogoXadrezService;

    @Inject
    AvaliacaoService avaliacaoService;

    @GET
    public Response findAll() {
        List<TemaClienteResponseDTO> lista = temaService.findVitrineAtivos()
                .stream()
                .map(TemaMapper::toClienteResponseDTO)
                .toList();
        return Response.ok(lista).build();
    }

    @GET
    @Path("/{slug}")
    public Response findBySlug(@PathParam("slug") String slug) {
        Tema tema = temaService.findVitrineBySlug(slug);
        return Response.ok(TemaMapper.toClienteResponseDTO(tema)).build();
    }

    @GET
    @Path("/{slug}/jogos")
    public Response findJogosBySlug(@PathParam("slug") String slug) {
        temaService.findVitrineBySlug(slug);
        List<JogoXadrez> entidades = jogoXadrezService.findByTemaSlug(slug);
        List<Long> ids = entidades.stream().map(JogoXadrez::getId).filter(id -> id != null).toList();
        Map<Long, JogoAvaliacaoStats> stats = avaliacaoService.obterEstatisticasPorJogos(ids);
        List<JogoXadrezClienteResponseDTO> jogos = entidades.stream()
                .map(jogo -> {
                    JogoAvaliacaoStats stat = stats.getOrDefault(jogo.getId(), new JogoAvaliacaoStats(0.0, 0L));
                    return JogoXadrezMapper.toClienteResponseDTO(jogo, stat.mediaEstrelas(), stat.totalAvaliacoes());
                })
                .toList();
        return Response.ok(jogos).build();
    }

    @GET
    @Path("/{id}/imagem")
    @PermitAll
    @Produces({ "image/jpeg", "image/png", "image/webp" })
    public Response getImagem(
            @PathParam("id") Long id,
            @QueryParam("v") String version,
            @Context Request request) {
        return ImageResponseUtil.ok(request, temaService.downloadImagem(id), version);
    }
}
