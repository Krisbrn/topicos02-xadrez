package br.unitins.tp1.xadrez.e.comerce.DTO;

import com.fasterxml.jackson.annotation.JsonSubTypes;
import com.fasterxml.jackson.annotation.JsonTypeInfo;
import jakarta.validation.constraints.NotBlank;

/**
 * DTO Base para o fluxo de processamento de pagamento.
 * Define apenas o tipo de pagamento, permitindo polimorfismo.
 */
@JsonTypeInfo(use = JsonTypeInfo.Id.NAME, include = JsonTypeInfo.As.PROPERTY, property = "tipo", visible = true)
@JsonSubTypes({
    @JsonSubTypes.Type(value = PagamentoPixDTO.class, name = "PIX"),
    @JsonSubTypes.Type(value = PagamentoBoletoDTO.class, name = "BOLETO"),
    @JsonSubTypes.Type(value = PagamentoCartaoCreditoDTO.class, name = "CARTAO_CREDITO"),
    @JsonSubTypes.Type(value = PagamentoCartaoDebitoDTO.class, name = "CARTAO_DEBITO")
})
public abstract class PagamentoDTO {

    @NotBlank(message = "tipo é obrigatório")
    protected String tipo;

    protected PagamentoDTO() {
        // Construtor padrão usado pelo Jackson durante a desserialização
    }

    public PagamentoDTO(String tipo) {
        this.tipo = tipo;
    }

    public String getTipo() {
        return tipo;
    }

    public void setTipo(String tipo) {
        this.tipo = tipo;
    }
}
