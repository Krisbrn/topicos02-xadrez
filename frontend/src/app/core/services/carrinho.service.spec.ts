import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { EMPTY } from 'rxjs';
import { vi } from 'vitest';

import { CarrinhoService } from './carrinho.service';
import { AuthService } from './auth.service';
import { PendingActionService } from './pending-action.service';
import { CarrinhoResponseDTO } from '../models/carrinho.model';

const SAMPLE_CART: CarrinhoResponseDTO = {
  itens: [
    {
      jogoId: 1,
      nome: 'Jogo Clássico Madeira',
      descricao: 'Jogo completo',
      imagemUrl: '/cliente/jogo-xadrez/1/imagem',
      temaNome: 'Clássico',
      temaSlug: 'classico',
      temaCorDestaque: '#1976d2',
      precoUnitario: 449.9,
      quantidade: 2,
      subtotal: 899.8,
      estoqueDisponivel: 12,
      disponivel: true,
      estoqueInsuficiente: false,
      adicionadoEm: '2026-12-01T14:00:00Z'
    }
  ],
  totalItensDistintos: 1,
  totalQuantidade: 2,
  subtotal: 899.8,
  temIndisponiveis: false,
  expiraEmSegundos: 2592000
};

describe('CarrinhoService', () => {
  let service: CarrinhoService;
  let authService: AuthService;
  let httpMock: HttpTestingController;
  let router: Router;
  let snackBarOpenSpy: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    window.sessionStorage.clear();
    snackBarOpenSpy = vi.fn().mockReturnValue({ onAction: () => EMPTY });

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        AuthService,
        CarrinhoService,
        { provide: MatSnackBar, useValue: { open: snackBarOpenSpy } }
      ]
    });

    service = TestBed.inject(CarrinhoService);
    authService = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    httpMock.verify();
    window.sessionStorage.clear();
  });

  it('deve carregar carrinho do backend quando usuário estiver autenticado', async () => {
    authService.authenticatedSignal.set(true);
    authService.currentUserSignal.set({ username: 'cliente', roles: ['CLIENTE'] });

    const promise = service.carregarCarrinho();

    const req = httpMock.expectOne('/api/me/carrinho');
    expect(req.request.method).toBe('GET');
    req.flush(SAMPLE_CART);

    const result = await promise;
    expect(result.totalQuantidade).toBe(2);
    expect(service.totalQuantidade()).toBe(2);
    expect(service.subtotal()).toBe(899.8);
    expect(service.vazio()).toBe(false);
  });

  it('deve salvar intenção pendente e iniciar login direto no Keycloak ao tentar adicionar item sem autenticação', () => {
    authService.clearSession();
    const loginSpy = vi.spyOn(authService, 'login').mockImplementation(() => {});
    const pendingActionService = TestBed.inject(PendingActionService);

    let emitted: CarrinhoResponseDTO | null | undefined;
    service.adicionarItem(1, 2).subscribe((res) => (emitted = res));

    expect(emitted).toBeNull();
    expect(loginSpy).toHaveBeenCalledTimes(1);
    expect(snackBarOpenSpy).toHaveBeenCalled();
    expect(pendingActionService.consume()).toEqual({
      type: 'ADD_TO_CART',
      jogoId: 1,
      quantidade: 2
    });
  });

  it('deve adicionar item via POST /api/me/carrinho/itens e atualizar signals', () => {
    authService.authenticatedSignal.set(true);

    service.adicionarItem(1, 2).subscribe();

    const req = httpMock.expectOne('/api/me/carrinho/itens');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ jogoId: 1, quantidade: 2 });
    req.flush(SAMPLE_CART);

    expect(service.totalQuantidade()).toBe(2);
    expect(service.quantidadeNoCarrinho(1)).toBe(2);
  });

  it('deve adicionar item e navegar para /checkout ao chamar comprarAgora autenticado', () => {
    authService.authenticatedSignal.set(true);
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    service.comprarAgora(1, 2).subscribe();

    const req = httpMock.expectOne('/api/me/carrinho/itens');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ jogoId: 1, quantidade: 2 });
    req.flush(SAMPLE_CART);

    expect(service.totalQuantidade()).toBe(2);
    expect(navigateSpy).toHaveBeenCalledWith(['/checkout']);
  });

  it('não deve navegar para /checkout quando comprarAgora falhar no backend', () => {
    authService.authenticatedSignal.set(true);
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    let result: CarrinhoResponseDTO | null | undefined;
    service.comprarAgora(1, 1).subscribe((res) => (result = res));

    const req = httpMock.expectOne('/api/me/carrinho/itens');
    req.flush({ detail: 'Estoque insuficiente' }, { status: 400, statusText: 'Bad Request' });

    expect(result).toBeNull();
    expect(navigateSpy).not.toHaveBeenCalled();
  });

  it('deve salvar ação pendente BUY_NOW e iniciar login ao chamar comprarAgora sem autenticação', () => {
    authService.clearSession();
    const loginSpy = vi.spyOn(authService, 'login').mockImplementation(() => {});
    const pendingActionService = TestBed.inject(PendingActionService);

    let emitted: CarrinhoResponseDTO | null | undefined;
    service.comprarAgora(4, 1).subscribe((res) => (emitted = res));

    expect(emitted).toBeNull();
    expect(loginSpy).toHaveBeenCalledTimes(1);
    expect(pendingActionService.consume()).toEqual({
      type: 'BUY_NOW',
      jogoId: 4,
      quantidade: 1
    });
  });

  it('deve atualizar quantidade via PUT e remover item via DELETE', () => {
    authService.authenticatedSignal.set(true);

    service.atualizarQuantidade(1, 3).subscribe();
    const putReq = httpMock.expectOne('/api/me/carrinho/itens/1');
    expect(putReq.request.method).toBe('PUT');
    expect(putReq.request.body).toEqual({ quantidade: 3 });
    putReq.flush({ ...SAMPLE_CART, totalQuantidade: 3 });
    expect(service.totalQuantidade()).toBe(3);

    service.removerItem(1).subscribe();
    const delReq = httpMock.expectOne('/api/me/carrinho/itens/1');
    expect(delReq.request.method).toBe('DELETE');
    delReq.flush({
      itens: [],
      totalItensDistintos: 0,
      totalQuantidade: 0,
      subtotal: 0,
      temIndisponiveis: false,
      expiraEmSegundos: null
    });
    expect(service.vazio()).toBe(true);
  });

  it('deve limpar estado local automaticamente ao encerrar sessão sem apagar no servidor', () => {
    authService.authenticatedSignal.set(true);

    service.adicionarItem(1, 2).subscribe();
    httpMock.expectOne('/api/me/carrinho/itens').flush(SAMPLE_CART);
    expect(service.totalQuantidade()).toBe(2);

    authService.clearSession();
    TestBed.flushEffects();

    expect(service.vazio()).toBe(true);
    expect(service.totalQuantidade()).toBe(0);
  });

  it('deve bloquear todas as operações de carrinho e não disparar chamadas HTTP para ADMIN', async () => {
    authService.authenticatedSignal.set(true);
    authService.currentUserSignal.set({ username: 'admin', roles: ['ADMIN', 'CLIENTE'] });
    TestBed.flushEffects();

    const loaded = await service.carregarCarrinho();
    expect(loaded.totalQuantidade).toBe(0);

    let addResult: CarrinhoResponseDTO | null | undefined;
    service.adicionarItem(1, 1).subscribe((res) => (addResult = res));
    expect(addResult).toBeNull();

    let buyResult: CarrinhoResponseDTO | null | undefined;
    service.comprarAgora(1, 1).subscribe((res) => (buyResult = res));
    expect(buyResult).toBeNull();

    let updResult: CarrinhoResponseDTO | null | undefined;
    service.atualizarQuantidade(1, 2).subscribe((res) => (updResult = res));
    expect(updResult).toBeNull();

    let remResult: CarrinhoResponseDTO | null | undefined;
    service.removerItem(1).subscribe((res) => (remResult = res));
    expect(remResult).toBeNull();

    let clearResult: boolean | undefined;
    service.limparCarrinho().subscribe((res) => (clearResult = res));
    expect(clearResult).toBe(false);

    httpMock.expectNone('/api/me/carrinho');
    httpMock.expectNone('/api/me/carrinho/itens');
    httpMock.expectNone('/api/me/carrinho/itens/1');
  });
});
