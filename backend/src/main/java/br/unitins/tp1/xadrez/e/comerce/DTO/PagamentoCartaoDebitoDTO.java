package br.unitins.tp1.xadrez.e.comerce.DTO;

import com.fasterxml.jackson.annotation.JsonTypeName;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

/**
 * DTO para pagamento com Cartão de Débito.
 * Recolhe dados do cartão do cliente, mas o número completo
 * e CVV nunca são persistidos no banco de dados.
 */
@JsonTypeName("CARTAO_DEBITO")
public class PagamentoCartaoDebitoDTO extends PagamentoDTO {

    @NotBlank(message = "banco é obrigatório")
    private String banco;

    @NotBlank(message = "nomeTitular é obrigatório")
    private String nomeTitular;

    @NotBlank(message = "numeroCartao é obrigatório")
    @Pattern(regexp = "\\d{13,19}", message = "numeroCartao deve ter entre 13 e 19 dígitos")
    private String numeroCartao;

    @NotBlank(message = "cvv é obrigatório")
    @Pattern(regexp = "\\d{3,4}", message = "cvv deve ter 3 ou 4 dígitos")
    private String cvv;

    public PagamentoCartaoDebitoDTO() {
        super("CARTAO_DEBITO");
    }

    public String getBanco() {
        return banco;
    }

    public void setBanco(String banco) {
        this.banco = banco;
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
