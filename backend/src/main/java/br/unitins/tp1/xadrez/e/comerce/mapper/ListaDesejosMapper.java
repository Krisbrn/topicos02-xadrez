package br.unitins.tp1.xadrez.e.comerce.mapper;

import java.util.Comparator;
import java.util.List;
import java.util.Map;

import br.unitins.tp1.xadrez.e.comerce.DTO.JogoXadrezSimplesResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.ListaDesejosResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.model.ListaDesejos;
import br.unitins.tp1.xadrez.e.comerce.repository.AvaliacaoRepository.JogoAvaliacaoStats;

public class ListaDesejosMapper {

    public static ListaDesejosResponseDTO toResponseDTO(ListaDesejos listaDesejos) {
        return toResponseDTO(listaDesejos, Map.of());
    }

    public static ListaDesejosResponseDTO toResponseDTO(
            ListaDesejos listaDesejos,
            Map<Long, JogoAvaliacaoStats> statsByJogoId) {
        if (listaDesejos == null) {
            return null;
        }

        Map<Long, JogoAvaliacaoStats> stats = statsByJogoId != null ? statsByJogoId : Map.of();
        List<JogoXadrezSimplesResponseDTO> jogos = listaDesejos.getJogos().stream()
            .map(jogo -> {
                JogoAvaliacaoStats stat = stats.getOrDefault(jogo.getId(), new JogoAvaliacaoStats(0.0, 0L));
                return new JogoXadrezSimplesResponseDTO(
                        jogo.getId(),
                        jogo.getNome(),
                        jogo.getPreco(),
                        JogoXadrezMapper.toImagemUrl(jogo),
                        stat.mediaEstrelas(),
                        stat.totalAvaliacoes());
            })
            .sorted(Comparator.comparing(JogoXadrezSimplesResponseDTO::id))
            .toList();

        return new ListaDesejosResponseDTO(
                listaDesejos.getId(),
                listaDesejos.getUsuario() != null ? listaDesejos.getUsuario().getId() : null,
                listaDesejos.getUsuario() != null ? listaDesejos.getUsuario().getEmail() : null,
                jogos,
                listaDesejos.getDataCadastro());
    }
}
