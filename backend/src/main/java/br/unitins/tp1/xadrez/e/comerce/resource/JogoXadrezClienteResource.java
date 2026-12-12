package br.unitins.tp1.xadrez.e.comerce.resource;

import java.util.List;
import java.util.Map;

import br.unitins.tp1.xadrez.e.comerce.DTO.JogoXadrezClienteResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.mapper.JogoXadrezMapper;
import br.unitins.tp1.xadrez.e.comerce.model.JogoXadrez;
import br.unitins.tp1.xadrez.e.comerce.repository.AvaliacaoRepository.JogoAvaliacaoStats;
import br.unitins.tp1.xadrez.e.comerce.service.AvaliacaoService;
import br.unitins.tp1.xadrez.e.comerce.service.JogoXadrezService;
import br.unitins.tp1.xadrez.e.comerce.util.ImageResponseUtil;
import jakarta.annotation.security.PermitAll;
import jakarta.inject.Inject;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.DefaultValue;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.QueryParam;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Request;
import jakarta.ws.rs.core.Response;
import org.eclipse.microprofile.openapi.annotations.tags.Tag;

@Path("/cliente/jogo-xadrez")
@Tag(name = "Cliente - Jogo Xadrez")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class JogoXadrezClienteResource {

    @Inject
    JogoXadrezService service;

    @Inject
    AvaliacaoService avaliacaoService;

    @GET
    public Response findAll() {
        List<JogoXadrez> jogos = service.findAll();
        return Response.ok(toClienteDTOs(jogos)).build();
    }

    @GET
    @Path("/find/kit-peca/{kitPecaId}")
    public Response findByKitPeca(@PathParam("kitPecaId") Long kitPecaId) {
        return Response.ok(toClienteDTOs(service.findByKitPeca(kitPecaId))).build();
    }

    @GET
    @Path("/find/tabuleiro/{tabuleiroId}")
    public Response findByTabuleiro(@PathParam("tabuleiroId") Long tabuleiroId) {
        return Response.ok(toClienteDTOs(service.findByTabuleiro(tabuleiroId))).build();
    }

    @GET
    @Path("/find/tema/{slug}")
    public Response findByTemaSlug(@PathParam("slug") String slug) {
        return Response.ok(toClienteDTOs(service.findByTemaSlug(slug))).build();
    }

    @GET
    @Path("/{id}")
    public Response findById(@PathParam("id") Long id) {
        JogoXadrez jogoXadrez = service.findById(id);
        Map<Long, JogoAvaliacaoStats> stats = jogoXadrez.getId() != null
                ? avaliacaoService.obterEstatisticasPorJogos(List.of(jogoXadrez.getId()))
                : Map.of();
        JogoAvaliacaoStats stat = stats.getOrDefault(jogoXadrez.getId(), new JogoAvaliacaoStats(0.0, 0L));
        return Response.ok(JogoXadrezMapper.toClienteResponseDTO(jogoXadrez, stat.mediaEstrelas(), stat.totalAvaliacoes())).build();
    }

    @GET
    @Path("/{id}/imagem")
    @PermitAll
    @Produces({ "image/jpeg", "image/png", "image/webp" })
    public Response getImagem(
            @PathParam("id") Long id,
            @QueryParam("v") String version,
            @Context Request request) {
        return ImageResponseUtil.ok(request, service.downloadImagem(id), version);
    }

    @GET
    @Path("/{id}/avaliacoes/resumo")
    @PermitAll
    public Response obterResumoAvaliacoes(@PathParam("id") Long id) {
        return Response.ok(avaliacaoService.obterResumo(id)).build();
    }

    @GET
    @Path("/{id}/avaliacoes")
    @PermitAll
    public Response listarAvaliacoes(
            @PathParam("id") Long id,
            @QueryParam("nota") Integer nota,
            @QueryParam("comFotos") Boolean comFotos,
            @QueryParam("ordenarPor") @DefaultValue("RECENTES") String ordenarPor,
            @QueryParam("page") @DefaultValue("0") int page,
            @QueryParam("size") @DefaultValue("10") int size) {
        return Response.ok(avaliacaoService.listarPorJogo(id, nota, comFotos, ordenarPor, page, size)).build();
    }

    private List<JogoXadrezClienteResponseDTO> toClienteDTOs(List<JogoXadrez> jogos) {
        if (jogos == null || jogos.isEmpty()) {
            return List.of();
        }
        List<Long> ids = jogos.stream()
                .map(JogoXadrez::getId)
                .filter(id -> id != null)
                .toList();
        Map<Long, JogoAvaliacaoStats> stats = avaliacaoService.obterEstatisticasPorJogos(ids);
        return jogos.stream()
                .map(jogo -> {
                    JogoAvaliacaoStats stat = stats.getOrDefault(jogo.getId(), new JogoAvaliacaoStats(0.0, 0L));
                    return JogoXadrezMapper.toClienteResponseDTO(jogo, stat.mediaEstrelas(), stat.totalAvaliacoes());
                })
                .toList();
    }

}