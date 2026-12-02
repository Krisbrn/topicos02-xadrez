import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';

import { CheckoutService } from './checkout.service';
import { AuthService } from './auth.service';
import { CarrinhoService } from './carrinho.service';

describe('CheckoutService', () => {
  let service: CheckoutService;
  let authService: AuthService;
  let httpMock: HttpTestingController;
  let limparEstadoLocalSpy: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    limparEstadoLocalSpy = vi.fn();

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        AuthService,
        CheckoutService,
        { provide: CarrinhoService, useValue: { limparEstadoLocal: limparEstadoLocalSpy } }
      ]
    });

    service = TestBed.inject(CheckoutService);
    authService = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('deve consultar preview com cupomCodigo na query string', () => {
    service.preview('CUPOM_FRETE').subscribe((res) => {
      expect(res.valorTotal).toBe(210);
    });

    const req = httpMock.expectOne('/api/me/carrinho/checkout/preview?cupomCodigo=CUPOM_FRETE');
    expect(req.request.method).toBe('GET');
    req.flush({
      carrinho: { itens: [], totalItensDistintos: 0, totalQuantidade: 0, subtotal: 200, temIndisponiveis: false },
      subtotal: 200,
      desconto: 0,
      frete: 0,
      taxas: 10,
      valorTotal: 210,
      cupomCodigo: 'CUPOM_FRETE',
      cupomTipo: 'FRETEGRATIS',
      cupomAplicado: true,
      cadastroCompleto: true,
      prontoParaFinalizar: true
    });
  });

  it('deve finalizar checkout via POST e limpar estado local do carrinho', () => {
    service
      .finalizar({
        enderecoId: 5,
        cupomCodigo: null,
        pagamento: { tipo: 'PIX' }
      })
      .subscribe((res) => {
        expect(res.pedido.id).toBe(99);
        expect(res.pagamento.chavePix).toBe('pix-123');
      });

    const req = httpMock.expectOne('/api/me/carrinho/checkout');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      enderecoId: 5,
      cupomCodigo: null,
      pagamento: { tipo: 'PIX' }
    });
    req.flush({
      pedido: { id: 99, status: 'AGUARDANDO_PAGAMENTO', valorTotal: 230, items: [] },
      pagamento: { id: 1, pedidoId: 99, tipo: 'PIX', status: 'PENDENTE', chavePix: 'pix-123', valor: 230 }
    });

    expect(limparEstadoLocalSpy).toHaveBeenCalledTimes(1);
  });

  it('deve bloquear preview e finalizar checkout para ADMIN sem chamar a API', () => {
    authService.authenticatedSignal.set(true);
    authService.currentUserSignal.set({ username: 'admin', roles: ['ADMIN', 'CLIENTE'] });

    let previewError: Error | undefined;
    service.preview('CUPOM10').subscribe({ error: (err) => (previewError = err) });
    expect(previewError).toBeTruthy();

    let finalizarError: Error | undefined;
    service
      .finalizar({
        enderecoId: 5,
        cupomCodigo: null,
        pagamento: { tipo: 'PIX' }
      })
      .subscribe({ error: (err) => (finalizarError = err) });
    expect(finalizarError).toBeTruthy();

    httpMock.expectNone('/api/me/carrinho/checkout/preview?cupomCodigo=CUPOM10');
    httpMock.expectNone('/api/me/carrinho/checkout');
    expect(limparEstadoLocalSpy).not.toHaveBeenCalled();
  });
});
