package br.unitins.tp1.xadrez.e.comerce.DTO;

import com.fasterxml.jackson.annotation.JsonTypeName;

/**
 * DTO para pagamento via Boleto.
 * Não requer campos adicionais de entrada;
 * linhaDigitavel, codigoBarras e dataVencimento são gerados no servidor.
 */
@JsonTypeName("BOLETO")
public class PagamentoBoletoDTO extends PagamentoDTO {

    public PagamentoBoletoDTO() {
        super("BOLETO");
    }
}
