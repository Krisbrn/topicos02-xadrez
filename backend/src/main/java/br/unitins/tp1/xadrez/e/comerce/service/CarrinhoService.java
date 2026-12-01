package br.unitins.tp1.xadrez.e.comerce.service;

import br.unitins.tp1.xadrez.e.comerce.DTO.CarrinhoItemRequestDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.CarrinhoItemUpdateDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.CarrinhoResponseDTO;

public interface CarrinhoService {

    CarrinhoResponseDTO obterMeuCarrinho();

    CarrinhoResponseDTO adicionarItem(CarrinhoItemRequestDTO dto);

    CarrinhoResponseDTO atualizarQuantidade(Long jogoId, CarrinhoItemUpdateDTO dto);

    CarrinhoResponseDTO removerItem(Long jogoId);

    void limparMeuCarrinho();
}
