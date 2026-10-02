package br.unitins.tp1.xadrez.e.comerce.DTO;


import com.fasterxml.jackson.annotation.JsonSubTypes;
import com.fasterxml.jackson.annotation.JsonTypeInfo;

import java.math.BigDecimal;

@JsonTypeInfo(use = JsonTypeInfo.Id.NAME, include = JsonTypeInfo.As.PROPERTY, property = "tipo")
@JsonSubTypes({
    @JsonSubTypes.Type(value = RelogioDigitalRequestDTO.class, name = "DIGITAL"),
    @JsonSubTypes.Type(value = RelogioAnalogicoRequestDTO.class, name = "ANALOGICO")
})

public interface RelogioRequestDTO {
    String modelo();
    String dimensoes();
    Long fabricanteId();
    BigDecimal custoProducao();
}
