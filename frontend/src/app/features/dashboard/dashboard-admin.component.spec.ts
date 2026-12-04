import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';

import { DashboardAdminComponent } from './dashboard-admin.component';
import { DashboardService } from '../../core/services/dashboard.service';
import { DashboardAdminResponseDTO } from '../../core/models/dashboard.model';

const MOCK_DASHBOARD: DashboardAdminResponseDTO = {
  periodoDias: 30,
  kpis: {
    receitaConfirmada: 2450.5,
    ticketMedio: 490.1,
    totalPedidosPeriodo: 7,
    pedidosAguardandoPagamento: 2,
    pedidosProntosParaEnvio: 3,
    pedidosEmEntrega: 1,
    pedidosEntreguesPeriodo: 4,
    totalClientes: 15,
    totalJogosAtivos: 12,
    jogosEstoqueBaixo: 2,
    jogosEsgotados: 1,
    cuponsAtivos: 4,
    totalAvaliacoesAtivas: 18,
    mediaAvaliacoes: 4.8
  },
  pedidosPorStatus: [
    { status: 'AGUARDANDO_PAGAMENTO', quantidade: 2, valorTotal: 600 },
    { status: 'PAGO', quantidade: 3, valorTotal: 1450.5 },
    { status: 'ENTREGUE', quantidade: 2, valorTotal: 1000 }
  ],
  receitaPorDia: [
    { data: '2026-12-01', pedidos: 1, receita: 450.5 },
    { data: '2026-12-02', pedidos: 2, receita: 1000 },
    { data: '2026-12-03', pedidos: 2, receita: 1000 }
  ],
  topJogosVendidos: [
    {
      jogoId: 1,
      nome: 'Jogo Staunton Oficial',
      imagemUrl: null,
      unidadesVendidas: 4,
      receitaTotal: 1800,
      estoqueDisponivel: 6
    }
  ],
  alertasEstoque: [
    {
      jogoId: 9,
      nome: 'Batalha em Asgard',
      imagemUrl: null,
      estoqueDisponivel: 0,
      preco: 1199.9
    }
  ],
  pedidosRecentes: [
    {
      id: 42,
      clienteNome: 'Samuel Araújo',
      clienteEmail: 'samuel@xadrez.com',
      status: 'PAGO',
      valorTotal: 545,
      totalUnidades: 2,
      dataCadastro: '2026-12-03T10:00:00'
    }
  ]
};

describe('DashboardAdminComponent', () => {
  let fixture: ComponentFixture<DashboardAdminComponent>;
  let component: DashboardAdminComponent;
  let dashboardServiceMock: {
    obterResumo: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    dashboardServiceMock = {
      obterResumo: vi.fn().mockReturnValue(of(MOCK_DASHBOARD))
    };

    await TestBed.configureTestingModule({
      imports: [DashboardAdminComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideAnimationsAsync(),
        { provide: DashboardService, useValue: dashboardServiceMock }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(DashboardAdminComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('deve carregar KPIs, ranking, alertas de estoque e pedidos recentes', () => {
    expect(dashboardServiceMock.obterResumo).toHaveBeenCalledWith(30);
    expect(component.totalAcoesPendentes()).toBe(5);
    expect(component.possuiReceitaNoGrafico()).toBe(true);

    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Dashboard Administrativo');
    expect(text).toContain('Jogo Staunton Oficial');
    expect(text).toContain('Batalha em Asgard');
    expect(text).toContain('Esgotado');
    expect(text).toContain('#42');
  });

  it('deve recarregar métricas ao alterar período selecionado', () => {
    component.alterarPeriodo(7);
    expect(component.periodoSelecionado()).toBe(7);
    expect(dashboardServiceMock.obterResumo).toHaveBeenCalledWith(7);
  });

  it('deve exibir estado de erro quando a consulta falhar', () => {
    dashboardServiceMock.obterResumo.mockReturnValueOnce(throwError(() => new Error('500')));
    component.dados.set(null);
    component.carregar(30);
    fixture.detectChanges();

    expect(component.erro()).toContain('Não foi possível carregar');
    expect(fixture.nativeElement.textContent).toContain('Erro ao carregar dashboard');
  });
});
