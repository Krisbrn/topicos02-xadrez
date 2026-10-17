package br.unitins.tp1.xadrez.e.comerce.DTO;

import com.fasterxml.jackson.annotation.JsonTypeName;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;

/**
 * DTO para pagamento com Cartão de Crédito.
 * Recolhe dados do cartão do cliente, mas o número completo
 * e CVV nunca são persistidos no banco de dados.
 */
@JsonTypeName("CARTAO_CREDITO")
public class PagamentoCartaoCreditoDTO extends PagamentoDTO {

    @NotBlank(message = "bandeira é obrigatória")
    private String bandeira;

    @Positive(message = "parcelas deve ser positivo")
    @Min(value = 1, message = "parcelas mínima é 1")
    private Integer parcelas;

    @NotBlank(message = "nomeTitular é obrigatório")
    private String nomeTitular;

    @NotBlank(message = "numeroCartao é obrigatório")
    @Pattern(regexp = "\\d{13,19}", message = "numeroCartao deve ter entre 13 e 19 dígitos")
    private String numeroCartao;

    @NotBlank(message = "cvv é obrigatório")
    @Pattern(regexp = "\\d{3,4}", message = "cvv deve ter 3 ou 4 dígitos")
    private String cvv;

    public PagamentoCartaoCreditoDTO() {
        super("CARTAO_CREDITO");
    }

    public String getBandeira() {
        return bandeira;
    }

    public void setBandeira(String bandeira) {
        this.bandeira = bandeira;
    }

    public Integer getParcelas() {
        return parcelas;
    }

    public void setParcelas(Integer parcelas) {
        this.parcelas = parcelas;
    }

    public String getNomeTitular() {
        return nomeTitular;
    }

    public void setNomeTitular(String nomeTitular) {
        this.nomeTitular = nomeTitular;
    }

    public String getNumeroCartao() {
        return numeroCartao;
    }

    public void setNumeroCartao(String numeroCartao) {
        this.numeroCartao = numeroCartao;
    }

    public String getCvv() {
        return cvv;
    }

    public void setCvv(String cvv) {
        this.cvv = cvv;
    }
}
