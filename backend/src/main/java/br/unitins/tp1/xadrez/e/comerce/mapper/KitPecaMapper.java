package br.unitins.tp1.xadrez.e.comerce.mapper;

import br.unitins.tp1.xadrez.e.comerce.util.ImageUrlUtil;

import java.util.Collections;
import java.util.stream.Collectors;

import br.unitins.tp1.xadrez.e.comerce.DTO.FabricanteClienteResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.FabricanteResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.KitPecaClienteResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.KitPecaRequestDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.KitPecaResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.model.ItemKit;
import br.unitins.tp1.xadrez.e.comerce.model.KitPeca;
import br.unitins.tp1.xadrez.e.comerce.repository.FabricanteRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.PecaRepository;

public class KitPecaMapper {
    public static KitPeca toEntity(KitPecaRequestDTO dto, PecaRepository pecaRepository, FabricanteRepository fabricanteRepository) {
        if (dto == null)
            return null;
        KitPeca kitPeca = new KitPeca();
        kitPeca.setNome(dto.nome() != null && !dto.nome().isBlank() ? dto.nome().trim() : null);
        kitPeca.setCustoProducao(dto.custoProducao());
        kitPeca.setFabricante(fabricanteRepository.findById(dto.fabricanteId()));
        kitPeca.setItens(dto.itens().stream()
            .map(itemDto -> {
                ItemKit item = new ItemKit();
                item.setKit(kitPeca);
                item.setPeca(pecaRepository.findById(itemDto.pecaId()));
                item.setQuantidade(itemDto.quantidade());
                return item;
            })
            .collect(Collectors.toList()));
        return kitPeca;
    }

    public static KitPecaResponseDTO toResponseDTO(KitPeca kitPeca) {
        if (kitPeca == null)
            return null;

        FabricanteResponseDTO fabricanteDTO = kitPeca.getFabricante() != null
            ? FabricanteMapper.toResponseDTO(kitPeca.getFabricante())
            : null;

        var itens = kitPeca.getItens() != null
            ? kitPeca.getItens().stream().map(ItemKitMapper::toResponseDTO).collect(Collectors.toList())
            : Collections.<br.unitins.tp1.xadrez.e.comerce.DTO.ItemKitResponseDTO>emptyList();

        return new KitPecaResponseDTO(
            kitPeca.getId(),
            kitPeca.getNome(),
            itens,
            kitPeca.getCustoProducao(),
            fabricanteDTO,
            TemaMapper.toAdminResumoDTO(kitPeca.getTema()),
            toImagemUrl(kitPeca),
            kitPeca.isAcessivelFrontend(),
            kitPeca.getDataCadastro()
        );
    }

    public static KitPecaClienteResponseDTO toClienteResponseDTO(KitPeca kitPeca) {
        if (kitPeca == null)
            return null;

        FabricanteClienteResponseDTO fabricanteDTO = kitPeca.getFabricante() != null
            ? FabricanteMapper.toClienteResponseDTO(kitPeca.getFabricante())
            : null;

        var itens = kitPeca.getItens() != null
            ? kitPeca.getItens().stream().map(ItemKitMapper::toClienteResponseDTO).collect(Collectors.toList())
            : Collections.<br.unitins.tp1.xadrez.e.comerce.DTO.ItemKitClienteResponseDTO>emptyList();

        return new KitPecaClienteResponseDTO(
            kitPeca.getId(),
            kitPeca.getNome(),
            itens,
            fabricanteDTO,
            TemaMapper.toResumoDTO(kitPeca.getTema()),
            toImagemUrl(kitPeca)
        );
    }

    public static String toImagemUrl(KitPeca kitPeca) {
        if (kitPeca == null || kitPeca.getId() == null) {
            return null;
        }
        return ImageUrlUtil.versionedUrl("/cliente/kit-peca/" + kitPeca.getId() + "/imagem", kitPeca.getImageKey());
    }
}
