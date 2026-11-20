package br.unitins.tp1.xadrez.e.comerce.mapper;

import br.unitins.tp1.xadrez.e.comerce.DTO.MaterialResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.PecaClienteResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.PecaRequestDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.PecaResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.model.CorPeca;
import br.unitins.tp1.xadrez.e.comerce.model.Material;
import br.unitins.tp1.xadrez.e.comerce.model.Peca;
import br.unitins.tp1.xadrez.e.comerce.model.TipoPeca;

public class PecaMapper {
    public static Peca toEntity(PecaRequestDTO dto, Material material) {
        if (dto == null)
            return null;
        Peca peca = new Peca();
        peca.setCor(CorPeca.valueOf(dto.corId()));
        peca.setTipo(TipoPeca.valueOf(dto.tipoId()));
        peca.setMaterial(material);
        peca.setDiametroCm(dto.diametroCm());
        peca.setAlturaCm(dto.alturaCm());
        return peca;
    }

    public static PecaResponseDTO toResponseDTO(Peca peca) {
        if (peca == null)
            return null;
        
        MaterialResponseDTO materialDTO = peca.getMaterial() != null 
            ? MaterialMapper.toResponseDTO(peca.getMaterial())
            : null;
        
        return new PecaResponseDTO(
            peca.getId(),
            peca.getCor().getNome(),
            peca.getTipo().getNome(),
            materialDTO,
            peca.getDiametroCm(),
            peca.getAlturaCm(),
            toImagemUrl(peca),
            peca.getDataCadastro()
        );
    }

    public static PecaClienteResponseDTO toClienteResponseDTO(Peca peca) {
        if (peca == null)
            return null;

        MaterialResponseDTO materialDTO = peca.getMaterial() != null
            ? MaterialMapper.toResponseDTO(peca.getMaterial())
            : null;

        return new PecaClienteResponseDTO(
            peca.getId(),
            peca.getCor().getNome(),
            peca.getTipo().getNome(),
            materialDTO,
            peca.getDiametroCm(),
            peca.getAlturaCm(),
            toImagemUrl(peca)
        );
    }

    public static String toImagemUrl(Peca peca) {
        if (peca == null || peca.getId() == null || peca.getImageKey() == null || peca.getImageKey().isBlank()) {
            return null;
        }
        return "/cliente/peca/" + peca.getId() + "/imagem";
    }
}
