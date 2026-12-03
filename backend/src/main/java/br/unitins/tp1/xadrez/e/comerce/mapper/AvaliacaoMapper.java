package br.unitins.tp1.xadrez.e.comerce.mapper;

import java.util.List;

import br.unitins.tp1.xadrez.e.comerce.DTO.AvaliacaoAdminResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.AvaliacaoImagemResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.AvaliacaoResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.model.Avaliacao;
import br.unitins.tp1.xadrez.e.comerce.model.AvaliacaoImagem;
import br.unitins.tp1.xadrez.e.comerce.model.Usuario;

public final class AvaliacaoMapper {

    private AvaliacaoMapper() {
    }

    public static AvaliacaoResponseDTO toResponseDTO(Avaliacao avaliacao) {
        if (avaliacao == null) {
            return null;
        }
        List<AvaliacaoImagemResponseDTO> imagens = avaliacao.getImagens() == null
                ? List.of()
                : avaliacao.getImagens().stream()
                        .map(AvaliacaoMapper::toImagemResponseDTO)
                        .toList();

        return new AvaliacaoResponseDTO(
                avaliacao.getId(),
                avaliacao.getJogo() != null ? avaliacao.getJogo().getId() : null,
                avaliacao.getJogo() != null ? avaliacao.getJogo().getNome() : null,
                avaliacao.getPedido() != null ? avaliacao.getPedido().getId() : null,
                formatarNomePublico(avaliacao.getUsuario()),
                avaliacao.getNota(),
                avaliacao.getTitulo(),
                avaliacao.getComentario(),
                avaliacao.isCompraVerificada(),
                imagens,
                avaliacao.getDataCadastro(),
                avaliacao.getDataAtualizacao());
    }

    public static AvaliacaoAdminResponseDTO toAdminResponseDTO(Avaliacao avaliacao) {
        if (avaliacao == null) {
            return null;
        }
        List<AvaliacaoImagemResponseDTO> imagens = avaliacao.getImagens() == null
                ? List.of()
                : avaliacao.getImagens().stream()
                        .map(AvaliacaoMapper::toImagemResponseDTO)
                        .toList();

        return new AvaliacaoAdminResponseDTO(
                avaliacao.getId(),
                avaliacao.getJogo() != null ? avaliacao.getJogo().getId() : null,
                avaliacao.getJogo() != null ? avaliacao.getJogo().getNome() : null,
                avaliacao.getPedido() != null ? avaliacao.getPedido().getId() : null,
                avaliacao.getUsuario() != null ? avaliacao.getUsuario().getId() : null,
                avaliacao.getUsuario() != null ? avaliacao.getUsuario().getNome() : null,
                avaliacao.getUsuario() != null ? avaliacao.getUsuario().getEmail() : null,
                avaliacao.getNota(),
                avaliacao.getTitulo(),
                avaliacao.getComentario(),
                avaliacao.isCompraVerificada(),
                avaliacao.isAcessivelFrontend(),
                imagens,
                avaliacao.getDataCadastro(),
                avaliacao.getDataExclusao());
    }

    public static AvaliacaoImagemResponseDTO toImagemResponseDTO(AvaliacaoImagem imagem) {
        if (imagem == null) {
            return null;
        }
        return new AvaliacaoImagemResponseDTO(
                imagem.getId(),
                "/cliente/avaliacoes/imagens/" + imagem.getId(),
                imagem.getContentType(),
                imagem.getTamanhoBytes(),
                imagem.getOrdem());
    }

    public static String formatarNomePublico(Usuario usuario) {
        if (usuario == null || usuario.getNome() == null || usuario.getNome().isBlank()) {
            return "Cliente";
        }
        String[] partes = usuario.getNome().trim().split("\\s+");
        if (partes.length == 1) {
            return partes[0];
        }
        String ultimo = partes[partes.length - 1];
        if (ultimo.isEmpty()) {
            return partes[0];
        }
        return partes[0] + " " + Character.toUpperCase(ultimo.charAt(0)) + ".";
    }
}
