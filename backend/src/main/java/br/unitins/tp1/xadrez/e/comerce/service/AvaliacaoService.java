package br.unitins.tp1.xadrez.e.comerce.service;

import java.util.Collection;
import java.util.List;
import java.util.Map;

import org.jboss.resteasy.reactive.multipart.FileUpload;

import br.unitins.tp1.xadrez.e.comerce.DTO.AvaliacaoAdminResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.AvaliacaoElegibilidadeResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.AvaliacaoPaginaResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.AvaliacaoRequestDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.AvaliacaoResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.AvaliacaoResumoResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.AvaliacaoUpdateDTO;
import br.unitins.tp1.xadrez.e.comerce.repository.AvaliacaoRepository.JogoAvaliacaoStats;

public interface AvaliacaoService {

    AvaliacaoResumoResponseDTO obterResumo(Long jogoId);

    AvaliacaoPaginaResponseDTO<AvaliacaoResponseDTO> listarPorJogo(
            Long jogoId,
            Integer nota,
            Boolean comFotos,
            String ordenarPor,
            int page,
            int size);

    StorageObject downloadImagem(Long imagemId);

    Map<Long, JogoAvaliacaoStats> obterEstatisticasPorJogos(Collection<Long> jogoIds);

    AvaliacaoElegibilidadeResponseDTO verificarElegibilidade(Long usuarioId, Long jogoId);

    List<AvaliacaoResponseDTO> listarMinhasAvaliacoes(Long usuarioId);

    AvaliacaoResponseDTO criar(Long usuarioId, AvaliacaoRequestDTO dto, List<FileUpload> imagens);

    AvaliacaoResponseDTO atualizar(Long usuarioId, Long avaliacaoId, AvaliacaoUpdateDTO dto, List<FileUpload> novasImagens);

    void excluirMinhaAvaliacao(Long usuarioId, Long avaliacaoId);

    AvaliacaoPaginaResponseDTO<AvaliacaoAdminResponseDTO> listarAdmin(
            Long jogoId,
            Integer nota,
            Boolean apenasAtivas,
            int page,
            int size);

    void moderarAdmin(Long avaliacaoId);
}
