package br.unitins.tp1.xadrez.e.comerce.service;

import br.unitins.tp1.xadrez.e.comerce.DTO.CheckoutPreviewResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.CheckoutRequestDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.CheckoutResponseDTO;

public interface CheckoutService {

    CheckoutPreviewResponseDTO preview(String cupomCodigo);

    CheckoutResponseDTO finalizarCheckout(CheckoutRequestDTO dto);
}
