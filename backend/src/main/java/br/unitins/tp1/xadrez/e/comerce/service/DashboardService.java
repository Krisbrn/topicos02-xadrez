package br.unitins.tp1.xadrez.e.comerce.service;

import br.unitins.tp1.xadrez.e.comerce.DTO.DashboardAdminResponseDTO;

public interface DashboardService {

    DashboardAdminResponseDTO obterResumo(int dias);
}
