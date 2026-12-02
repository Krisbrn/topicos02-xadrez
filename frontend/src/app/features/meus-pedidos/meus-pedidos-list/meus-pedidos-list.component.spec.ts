import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { of } from 'rxjs';
import { vi } from 'vitest';

import { MeusPedidosListComponent } from './meus-pedidos-list.component';
import { MeService } from '../../../core/services/me.service';
import { AuthService } from '../../../core/services/auth.service';
import { PedidoResponseDTO } from '../../../core/models/pedido.model';

const MOCK_PEDIDOS: PedidoResponseDTO[] = [
  {
    id: 15,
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
  }
];

describe('MeusPedidosListComponent', () => {
  let fixture: ComponentFixture<MeusPedidosListComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MeusPedidosListComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideAnimationsAsync(),
        AuthService,
        {
          provide: MeService,
          useValue: { listarMeusPedidos: vi.fn().mockReturnValue(of(MOCK_PEDIDOS)) }
        }
      ]
    }).compileComponents();

    const authService = TestBed.inject(AuthService);
    authService.authenticatedSignal.set(true);
    authService.currentUserSignal.set({ username: 'cliente', roles: ['CLIENTE'] });

    fixture = TestBed.createComponent(MeusPedidosListComponent);
    fixture.detectChanges();
  });

  it('deve listar os pedidos do cliente autenticado', () => {
    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Pedido #15');
    expect(text).toContain('Jogo Clássico Madeira');
    expect(text).toContain('Aguardando Pagamento');
  });
});
