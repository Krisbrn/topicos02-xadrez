package br.unitins.tp1.xadrez.e.comerce.mapper;

import br.unitins.tp1.xadrez.e.comerce.util.ImageUrlUtil;

import java.math.BigDecimal;

import br.unitins.tp1.xadrez.e.comerce.DTO.JogoXadrezClienteResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.JogoXadrezRequestDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.JogoXadrezResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.KitPecaClienteResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.KitPecaResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.RelogioClienteResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.RelogioResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.TabuleiroClienteResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.TabuleiroResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.model.JogoXadrez;
import br.unitins.tp1.xadrez.e.comerce.model.KitPeca;
import br.unitins.tp1.xadrez.e.comerce.model.Relogio;
import br.unitins.tp1.xadrez.e.comerce.model.Tabuleiro;
import br.unitins.tp1.xadrez.e.comerce.model.Tema;

public class JogoXadrezMapper {
    public static JogoXadrez toEntity(JogoXadrezRequestDTO dto, KitPeca kitPeca, Tabuleiro tabuleiro, Relogio relogio) {
        return toEntity(dto, kitPeca, tabuleiro, relogio, null);
    }

    public static JogoXadrez toEntity(JogoXadrezRequestDTO dto, KitPeca kitPeca, Tabuleiro tabuleiro, Relogio relogio, Tema tema) {
        if (dto == null)
            return null;
        JogoXadrez jogoXadrez = new JogoXadrez();
        jogoXadrez.setNome(dto.nome());
        jogoXadrez.setPreco(dto.preco());
        jogoXadrez.setDescricao(dto.descricao());
        jogoXadrez.setEstoqueDisponivel(dto.estoqueDisponivel());
        jogoXadrez.setKitPeca(kitPeca);
        jogoXadrez.setTabuleiro(tabuleiro);
        jogoXadrez.setRelogio(relogio);
        jogoXadrez.setTema(tema);

        // Calcular custoProducao como soma dos 3 componentes
        if (kitPeca != null && tabuleiro != null) {
            BigDecimal soma = kitPeca.getCustoProducao()
                .add(tabuleiro.getCustoProducao());
            if (relogio != null) {
                soma = soma.add(relogio.getCustoProducao());
            }
            jogoXadrez.setCustoProducao(soma);
        }

        return jogoXadrez;
    }

    public static JogoXadrezResponseDTO toResponseDTO(JogoXadrez jogoXadrez) {
        if (jogoXadrez == null)
            return null;
        if (jogoXadrez.getKitPeca() == null || jogoXadrez.getTabuleiro() == null)
            return null;

        KitPecaResponseDTO kitPecaDTO = KitPecaMapper.toResponseDTO(jogoXadrez.getKitPeca());
        TabuleiroResponseDTO tabuleiroDTO = TabuleiroMapper.toResponseDTO(jogoXadrez.getTabuleiro());
        RelogioResponseDTO relogioDTO = jogoXadrez.getRelogio() != null ? RelogioMapper.toResponseDTO(jogoXadrez.getRelogio()) : null;

        return new JogoXadrezResponseDTO(
            jogoXadrez.getId(),
            jogoXadrez.getNome(),
            jogoXadrez.getPreco(),
            jogoXadrez.getCustoProducao(),
            jogoXadrez.getDescricao(),
            jogoXadrez.getEstoqueDisponivel(),
            kitPecaDTO,
            tabuleiroDTO,
            relogioDTO,
            TemaMapper.toAdminResumoDTO(jogoXadrez.getTema()),
            toImagemUrl(jogoXadrez),
            jogoXadrez.isAcessivelFrontend(),
            jogoXadrez.getDataCadastro()
        );
    }

    public static JogoXadrezClienteResponseDTO toClienteResponseDTO(JogoXadrez jogoXadrez) {
        return toClienteResponseDTO(jogoXadrez, 0.0, 0L);
    }

    public static JogoXadrezClienteResponseDTO toClienteResponseDTO(
            JogoXadrez jogoXadrez,
            double mediaAvaliacoes,
            long totalAvaliacoes) {
        if (jogoXadrez == null)
            return null;
        if (jogoXadrez.getKitPeca() == null || jogoXadrez.getTabuleiro() == null)
            return null;

        KitPecaClienteResponseDTO kitPecaDTO = KitPecaMapper.toClienteResponseDTO(jogoXadrez.getKitPeca());
        TabuleiroClienteResponseDTO tabuleiroDTO = TabuleiroMapper.toClienteResponseDTO(jogoXadrez.getTabuleiro());
        RelogioClienteResponseDTO relogioDTO = jogoXadrez.getRelogio() != null ? RelogioMapper.toClienteResponseDTO(jogoXadrez.getRelogio()) : null;

        return new JogoXadrezClienteResponseDTO(
            jogoXadrez.getId(),
            jogoXadrez.getNome(),
            jogoXadrez.getPreco(),
            jogoXadrez.getDescricao(),
            jogoXadrez.getEstoqueDisponivel(),
            kitPecaDTO,
            tabuleiroDTO,
            relogioDTO,
            TemaMapper.toResumoDTO(jogoXadrez.getTema()),
            toImagemUrl(jogoXadrez),
            mediaAvaliacoes,
            totalAvaliacoes
        );
    }

    public static String toImagemUrl(JogoXadrez jogoXadrez) {
        if (jogoXadrez == null || jogoXadrez.getId() == null) {
            return null;
        }
        return ImageUrlUtil.versionedUrl("/cliente/jogo-xadrez/" + jogoXadrez.getId() + "/imagem", jogoXadrez.getImageKey());
    }
}
