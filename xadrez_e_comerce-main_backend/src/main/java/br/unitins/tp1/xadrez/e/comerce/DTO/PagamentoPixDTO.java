package br.unitins.tp1.xadrez.e.comerce.DTO;

import com.fasterxml.jackson.annotation.JsonTypeName;

/**
 * DTO para pagamento via PIX.
 * Não requer campos adicionais de entrada;
 * chavePix, qrCodeCopiaECola e dataVencimento são gerados no servidor.
 */
@JsonTypeName("PIX")
public class PagamentoPixDTO extends PagamentoDTO {

    public PagamentoPixDTO() {
        super("PIX");
    }
}
