import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { MatSnackBar } from '@angular/material/snack-bar';
import { of } from 'rxjs';
import { vi } from 'vitest';

import { MeuPedidoDetailComponent } from './meu-pedido-detail.component';
import { MeService } from '../../../core/services/me.service';

describe('MeuPedidoDetailComponent', () => {
  let fixture: ComponentFixture<MeuPedidoDetailComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MeuPedidoDetailComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideAnimationsAsync(),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: convertToParamMap({ id: '77' }),
              queryParamMap: convertToParamMap({ confirmado: 'true' })
            }
          }
        },
        {
          provide: MeService,
          useValue: {
            obterMeuPedido: vi.fn().mockReturnValue(
              of({
                id: 77,
                usuarioId: 1,
                usuarioEmail: 'cliente@xadrez.com',
                status: 'AGUARDANDO_PAGAMENTO',
                subtotal: 449.9,
                desconto: 0,
                frete: 20,
                taxas: 22.5,
                valorTotal: 492.4,
                endereco: {
                  rua: 'Av. JK',
                  numero: '10',
                  cep: '77001-000',
                  bairro: 'Centro',
                  cidade: 'Palmas',
                  estado: 'TO'
                },
                items: [
                  { id: 1, jogoId: 1, jogoNome: 'Jogo Clássico Madeira', quantidade: 1, precoUnitario: 449.9, totalItem: 449.9 }
                ],
                dataCadastro: '2026-12-01T14:00:00'
              })
            ),
            obterPagamentoDoPedido: vi.fn().mockReturnValue(
              of({
                id: 3,
                pedidoId: 77,
                tipo: 'PIX',
                status: 'PENDENTE',
                valor: 492.4,
                chavePix: 'chave-pix-uuid-77',
                dataCadastro: '2026-12-01T14:00:00'
              })
            ),
            cancelarMeuPedido: vi.fn().mockReturnValue(of(void 0))
          }
        },
        { provide: MatSnackBar, useValue: { open: vi.fn() } }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(MeuPedidoDetailComponent);
    fixture.detectChanges();
  });

  it('deve exibir banner de confirmação, dados PIX e detalhes do pedido', () => {
    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Pedido #77 realizado com sucesso!');
    expect(text).toContain('chave-pix-uuid-77');
    expect(text).toContain('Pagamento ainda não confirmado.');
    expect(text).not.toContain('ambiente de demonstração');
    expect(text).toContain('Jogo Clássico Madeira');
    expect(text).toContain('Cancelar pedido');

    const tracker = fixture.nativeElement.querySelector('app-order-tracker');
    const currentStep: HTMLLIElement | null = fixture.nativeElement.querySelector(
      'app-order-tracker li.tracker-step[aria-current="step"]'
    );
    expect(tracker).toBeTruthy();
    expect(currentStep?.textContent).toContain('Pedido realizado');
  });
});
