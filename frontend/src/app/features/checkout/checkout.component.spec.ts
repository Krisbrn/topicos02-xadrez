import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { MatSnackBar } from '@angular/material/snack-bar';
import { of } from 'rxjs';
import { vi } from 'vitest';

import { CheckoutComponent } from './checkout.component';
import { MeService } from '../../core/services/me.service';
import { CheckoutService } from '../../core/services/checkout.service';
import { CepService } from '../../core/services/cep.service';
import { AuthService } from '../../core/services/auth.service';
import { CheckoutPreviewDTO, EnderecoDTO, MePerfilDTO } from '../../core/models/checkout.model';

const MOCK_PERFIL: MePerfilDTO = {
  id: 1,
  email: 'cliente@xadrez.com',
  nome: 'Cliente Teste',
  cpf: '529.982.247-25',
  telefone: '(63) 99999-9999',
  cadastroCompleto: true,
  enderecos: []
};

const MOCK_ENDERECOS: EnderecoDTO[] = [
  {
    id: 10,
    rua: 'Av. Teotônio Segurado',
    numero: '100',
    cep: '77001-002',
    bairro: 'Plano Diretor Sul',
    cidade: 'Palmas',
    estado: 'TO'
  }
];

const MOCK_PREVIEW: CheckoutPreviewDTO = {
  carrinho: {
    itens: [
      {
        jogoId: 1,
        nome: 'Jogo Clássico Madeira',
        descricao: 'Completo',
        precoUnitario: 449.9,
        quantidade: 1,
        subtotal: 449.9,
        estoqueDisponivel: 10,
        disponivel: true,
        estoqueInsuficiente: false
      }
    ],
    totalItensDistintos: 1,
    totalQuantidade: 1,
    subtotal: 449.9,
    temIndisponiveis: false,
    expiraEmSegundos: 2592000
  },
  subtotal: 449.9,
  desconto: 0,
  frete: 20,
  taxas: 22.5,
  valorTotal: 492.4,
  cupomCodigo: null,
  cupomTipo: null,
  cupomAplicado: false,
  cadastroCompleto: true,
  prontoParaFinalizar: true
};

describe('CheckoutComponent', () => {
  let fixture: ComponentFixture<CheckoutComponent>;
  let component: CheckoutComponent;
  let router: Router;
  let checkoutServiceMock: {
    preview: ReturnType<typeof vi.fn>;
    finalizar: ReturnType<typeof vi.fn>;
  };
  let meServiceMock: {
    obterMeuPerfil: ReturnType<typeof vi.fn>;
    listarMeusEnderecos: ReturnType<typeof vi.fn>;
    atualizarMeuPerfil: ReturnType<typeof vi.fn>;
    criarEndereco: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    checkoutServiceMock = {
      preview: vi.fn().mockReturnValue(of(MOCK_PREVIEW)),
      finalizar: vi.fn().mockReturnValue(
        of({
          pedido: { id: 77, status: 'AGUARDANDO_PAGAMENTO', valorTotal: 492.4, items: [] },
          pagamento: { id: 3, pedidoId: 77, tipo: 'PIX', status: 'PENDENTE', chavePix: 'pix-77' }
        })
      )
    };

    meServiceMock = {
      obterMeuPerfil: vi.fn().mockReturnValue(of(MOCK_PERFIL)),
      listarMeusEnderecos: vi.fn().mockReturnValue(of(MOCK_ENDERECOS)),
      atualizarMeuPerfil: vi.fn().mockReturnValue(of(void 0)),
      criarEndereco: vi.fn().mockReturnValue(of(MOCK_ENDERECOS[0]))
    };

    await TestBed.configureTestingModule({
      imports: [CheckoutComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideAnimationsAsync(),
        AuthService,
        { provide: MeService, useValue: meServiceMock },
        { provide: CheckoutService, useValue: checkoutServiceMock },
        { provide: CepService, useValue: { buscarCep: vi.fn().mockReturnValue(of(null)) } },
        { provide: MatSnackBar, useValue: { open: vi.fn() } }
      ]
    }).compileComponents();

    router = TestBed.inject(Router);
    fixture = TestBed.createComponent(CheckoutComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('deve carregar perfil, endereços e preview do checkout selecionando o primeiro endereço', () => {
    expect(component.enderecoSelecionadoId()).toBe(10);
    expect(component.podeFinalizar()).toBe(true);
    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Jogo Clássico Madeira');
    expect(text).toContain('Av. Teotônio Segurado');
  });

  it('deve aplicar cupom e atualizar o resumo financeiro', () => {
    checkoutServiceMock.preview.mockReturnValueOnce(
      of({ ...MOCK_PREVIEW, frete: 0, valorTotal: 472.4, cupomCodigo: 'CUPOM_FRETE', cupomAplicado: true })
    );

    component.cupomInput.set('CUPOM_FRETE');
    component.aplicarCupom();

    expect(checkoutServiceMock.preview).toHaveBeenCalledWith('CUPOM_FRETE');
    expect(component.cupomAplicadoCodigo()).toBe('CUPOM_FRETE');
    expect(component.preview()?.frete).toBe(0);
  });

  it('deve finalizar pedido com PIX e navegar para /meus-pedidos/:id?confirmado=true', () => {
    const navSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    component.confirmarPedido();

    expect(checkoutServiceMock.finalizar).toHaveBeenCalledWith({
      enderecoId: 10,
      cupomCodigo: null,
      pagamento: { tipo: 'PIX' }
    });
    expect(navSpy).toHaveBeenCalledWith(['/meus-pedidos', 77], {
      queryParams: { confirmado: 'true' }
    });
  });
});
