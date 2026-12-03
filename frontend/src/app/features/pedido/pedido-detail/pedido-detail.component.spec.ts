import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { MatSnackBar } from '@angular/material/snack-bar';
import { of } from 'rxjs';
import { vi } from 'vitest';

import { PedidoDetailComponent } from './pedido-detail.component';
import { PedidoService } from '../../../core/services/pedido.service';
import { PagamentoService } from '../../../core/services/pagamento.service';

describe('PedidoDetailComponent', () => {
  let fixture: ComponentFixture<PedidoDetailComponent>;
  let pedidoServiceMock: {
    findById: ReturnType<typeof vi.fn>;
    updateStatus: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    const pedidoBase = {
      id: 10,
      usuarioId: 1,
      usuarioEmail: 'cliente@xadrez.com',
      status: 'PAGO' as const,
      subtotal: 200,
      desconto: 0,
      frete: 20,
      taxas: 10,
      valorTotal: 230,
      items: [
        { id: 1, jogoId: 5, jogoNome: 'Jogo Clássico', quantidade: 1, precoUnitario: 200, totalItem: 200 }
      ],
      dataCadastro: '2026-12-02T20:00:00'
    };

    pedidoServiceMock = {
      findById: vi.fn().mockReturnValue(of(pedidoBase)),
      updateStatus: vi.fn().mockReturnValue(of({ ...pedidoBase, status: 'ENTREGUE' }))
    };

    await TestBed.configureTestingModule({
      imports: [PedidoDetailComponent],
      providers: [
        provideRouter([]),
        provideAnimationsAsync(),
        {
          provide: ActivatedRoute,
          useValue: {
            paramMap: of(convertToParamMap({ id: '10' }))
          }
        },
        { provide: PedidoService, useValue: pedidoServiceMock },
        {
          provide: PagamentoService,
          useValue: {
            simularConfirmacao: vi.fn().mockReturnValue(of(void 0)),
            simularRecusa: vi.fn().mockReturnValue(of(void 0)),
            simularEstorno: vi.fn().mockReturnValue(of(void 0))
          }
        },
        { provide: MatSnackBar, useValue: { open: vi.fn() } }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(PedidoDetailComponent);
    fixture.detectChanges();
  });

  it('deve carregar os detalhes do pedido e encerrar o estado de carregamento', () => {
    const component = fixture.componentInstance;
    expect(component.isLoading()).toBe(false);
    expect(component.pedido()?.id).toBe(10);
    expect(fixture.nativeElement.textContent).toContain('Jogo Clássico');
    expect(fixture.nativeElement.textContent).toContain('Marcar como Entregue');
  });

  it('deve atualizar status para ENTREGUE ao acionar atualizarStatusEntrega', () => {
    const component = fixture.componentInstance;
    component.atualizarStatusEntrega('ENTREGUE');
    fixture.detectChanges();

    expect(pedidoServiceMock.updateStatus).toHaveBeenCalledWith(10, 'ENTREGUE');
    expect(component.pedido()?.status).toBe('ENTREGUE');
  });
});
