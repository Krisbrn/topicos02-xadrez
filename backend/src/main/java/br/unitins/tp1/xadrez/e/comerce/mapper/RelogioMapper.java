package br.unitins.tp1.xadrez.e.comerce.mapper;

import br.unitins.tp1.xadrez.e.comerce.util.ImageUrlUtil;

import br.unitins.tp1.xadrez.e.comerce.DTO.FabricanteClienteResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.FabricanteResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.RelogioAnalogicoClienteResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.RelogioAnalogicoResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.RelogioClienteResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.RelogioDigitalClienteResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.RelogioDigitalResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.RelogioResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.model.Relogio;
import br.unitins.tp1.xadrez.e.comerce.model.RelogioAnalogico;
import br.unitins.tp1.xadrez.e.comerce.model.RelogioDigital;
import org.hibernate.Hibernate;

public class RelogioMapper {
    
    public static RelogioResponseDTO toResponseDTO(Relogio relogio) {
        if (relogio == null)
            return null;

        Relogio unproxied = (Relogio) Hibernate.unproxy(relogio);
        Class<?> realClass = Hibernate.getClass(unproxied);
        Boolean isDigital = realClass.equals(RelogioDigital.class);
        
        RelogioDigitalResponseDTO relogioDigitalDTO = isDigital 
            ? RelogioDigitalMapper.toResponseDTO((RelogioDigital) unproxied) 
            : null;
        
        RelogioAnalogicoResponseDTO relogioAnalogicoDTO = !isDigital 
            ? RelogioAnalogicoMapper.toResponseDTO((RelogioAnalogico) unproxied) 
            : null;

        FabricanteResponseDTO fabricanteDTO = relogio.getFabricante() != null 
            ? FabricanteMapper.toResponseDTO(relogio.getFabricante())
            : null;

        return new RelogioResponseDTO(
            relogio.getId(),
            relogio.getModelo(),
            relogio.getDimensoes(),
            relogio.getCustoProducao(),
            fabricanteDTO,
            relogioDigitalDTO,
            relogioAnalogicoDTO,
            toImagemUrl(relogio),
            relogio.getDataCadastro()
        );
    }

    public static RelogioClienteResponseDTO toClienteResponseDTO(Relogio relogio) {
        if (relogio == null)
            return null;

        Relogio unproxied = (Relogio) Hibernate.unproxy(relogio);
        Class<?> realClass = Hibernate.getClass(unproxied);
        Boolean isDigital = realClass.equals(RelogioDigital.class);

        RelogioDigitalClienteResponseDTO relogioDigitalDTO = isDigital 
            ? RelogioDigitalMapper.toClienteResponseDTO((RelogioDigital) unproxied) 
            : null;

        RelogioAnalogicoClienteResponseDTO relogioAnalogicoDTO = !isDigital 
            ? RelogioAnalogicoMapper.toClienteResponseDTO((RelogioAnalogico) unproxied) 
            : null;

        FabricanteClienteResponseDTO fabricanteDTO = relogio.getFabricante() != null
            ? FabricanteMapper.toClienteResponseDTO(relogio.getFabricante())
            : null;

        return new RelogioClienteResponseDTO(
            relogio.getId(),
            relogio.getModelo(),
            relogio.getDimensoes(),
            fabricanteDTO,
            relogioDigitalDTO,
            relogioAnalogicoDTO,
            toImagemUrl(relogio)
        );
    }

    public static String toImagemUrl(Relogio relogio) {
        if (relogio == null || relogio.getId() == null) {
            return null;
        }
        return ImageUrlUtil.versionedUrl("/cliente/relogio/" + relogio.getId() + "/imagem", relogio.getImageKey());
    }
}
