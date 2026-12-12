package br.unitins.tp1.xadrez.e.comerce.mapper;

import br.unitins.tp1.xadrez.e.comerce.util.ImageUrlUtil;

import br.unitins.tp1.xadrez.e.comerce.DTO.TemaClienteResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.TemaResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.TemaResumoDTO;
import br.unitins.tp1.xadrez.e.comerce.model.Tema;

public class TemaMapper {

    public static TemaResponseDTO toResponseDTO(Tema tema) {
        if (tema == null) {
            return null;
        }
        return new TemaResponseDTO(
            tema.getId(),
            tema.getNome(),
            tema.getSlug(),
            tema.getDescricao(),
            tema.getCorDestaque(),
            tema.isAtivo(),
            tema.getOrdemExibicao(),
            tema.isAcessivelFrontend(),
            tema.getDataExclusao(),
            toImagemUrl(tema),
            tema.getDataCadastro()
        );
    }

    public static TemaClienteResponseDTO toClienteResponseDTO(Tema tema) {
        if (tema == null) {
            return null;
        }
        return new TemaClienteResponseDTO(
            tema.getId(),
            tema.getNome(),
            tema.getSlug(),
            tema.getDescricao(),
            tema.getCorDestaque(),
            tema.getOrdemExibicao(),
            toImagemUrl(tema)
        );
    }

    public static TemaResumoDTO toResumoDTO(Tema tema) {
        if (tema == null || !tema.isAcessivelFrontend()) {
            return null;
        }
        return new TemaResumoDTO(
            tema.getId(),
            tema.getNome(),
            tema.getSlug(),
            tema.getCorDestaque()
        );
    }

    public static TemaResumoDTO toAdminResumoDTO(Tema tema) {
        if (tema == null) {
            return null;
        }
        return new TemaResumoDTO(
            tema.getId(),
            tema.getNome(),
            tema.getSlug(),
            tema.getCorDestaque()
        );
    }

    public static String toImagemUrl(Tema tema) {
        if (tema == null || tema.getId() == null) {
            return null;
        }
        return ImageUrlUtil.versionedUrl("/cliente/tema/" + tema.getId() + "/imagem", tema.getImageKey());
    }
}
