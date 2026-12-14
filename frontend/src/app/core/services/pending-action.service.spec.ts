import { TestBed } from '@angular/core/testing';
import { Location } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { EMPTY } from 'rxjs';
import { vi } from 'vitest';

import { PendingActionService } from './pending-action.service';
import { AuthService } from './auth.service';
import { CarrinhoService } from './carrinho.service';
import { ListaDesejosService } from './lista-desejos.service';
import { initializeAppSession } from '../../app.config';

async function flushMicrotasks(): Promise<void> {
  await Promise.resolve();
  await Promise.resolve();
  await Promise.resolve();
}

describe('PendingActionService e retomada pós-login', () => {
  let pendingActionService: PendingActionService;
  let httpMock: HttpTestingController;
  let replaceStateSpy: ReturnType<typeof vi.fn>;
  let snackBarOpenSpy: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    window.sessionStorage.clear();
    replaceStateSpy = vi.fn();
    snackBarOpenSpy = vi.fn().mockReturnValue({ onAction: () => EMPTY });

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        AuthService,
        CarrinhoService,
        ListaDesejosService,
        PendingActionService,
        { provide: Location, useValue: { replaceState: replaceStateSpy } },
        { provide: MatSnackBar, useValue: { open: snackBarOpenSpy } }
      ]
    });

    pendingActionService = TestBed.inject(PendingActionService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    window.sessionStorage.clear();
  });

  it('deve salvar e consumir ação pendente apenas uma vez', () => {
    pendingActionService.save({ type: 'ADD_TO_CART', jogoId: 7, quantidade: 2 });

    expect(pendingActionService.consume()).toEqual({
      type: 'ADD_TO_CART',
      jogoId: 7,
      quantidade: 2
    });
    expect(pendingActionService.consume()).toBeNull();
  });

  it('deve descartar ação pendente expirada', () => {
    pendingActionService.save({ type: 'ADD_TO_WISHLIST', jogoId: 9 }, -1000);
    expect(pendingActionService.consume()).toBeNull();
  });

  it('deve adicionar item pendente ao carrinho e direcionar para /carrinho após login de CLIENTE', async () => {
    pendingActionService.save({ type: 'ADD_TO_CART', jogoId: 5, quantidade: 2 });

    const initPromise = TestBed.runInInjectionContext(() => initializeAppSession());

    httpMock.expectOne('/api/auth/me').flush({
      authenticated: true,
      user: { id: 'sub-1', username: 'cliente@xadrez.com', email: 'cliente@xadrez.com', nome: 'Cliente', roles: ['CLIENTE'] }
    });

    await flushMicrotasks();

    const cartPost = httpMock.expectOne('/api/me/carrinho/itens');
    expect(cartPost.request.method).toBe('POST');
    expect(cartPost.request.body).toEqual({ jogoId: 5, quantidade: 2 });
    cartPost.flush({
      itens: [],
      totalItensDistintos: 1,
      totalQuantidade: 2,
      subtotal: 200,
      temIndisponiveis: false,
      expiraEmSegundos: 3600
    });

    const wishlistGet = httpMock.expectOne('/api/me/lista-desejos');
    expect(wishlistGet.request.method).toBe('GET');
    wishlistGet.flush({ id: 1, usuarioId: 1, usuarioEmail: 'cliente@xadrez.com', jogos: [], dataCadastro: null });

    await initPromise;

    expect(replaceStateSpy).toHaveBeenCalledWith('/carrinho');
    expect(pendingActionService.consume()).toBeNull();
  });

  it('deve adicionar item pendente de BUY_NOW e direcionar para /checkout após login de CLIENTE', async () => {
    pendingActionService.save({ type: 'BUY_NOW', jogoId: 9, quantidade: 1 });

    const initPromise = TestBed.runInInjectionContext(() => initializeAppSession());

    httpMock.expectOne('/api/auth/me').flush({
      authenticated: true,
      user: { id: 'sub-1', username: 'cliente@xadrez.com', email: 'cliente@xadrez.com', nome: 'Cliente', roles: ['CLIENTE'] }
    });

    await flushMicrotasks();

    const cartPost = httpMock.expectOne('/api/me/carrinho/itens');
    expect(cartPost.request.method).toBe('POST');
    expect(cartPost.request.body).toEqual({ jogoId: 9, quantidade: 1 });
    cartPost.flush({
      itens: [],
      totalItensDistintos: 1,
      totalQuantidade: 1,
      subtotal: 499.9,
      temIndisponiveis: false,
      expiraEmSegundos: 3600
    });

    const wishlistGet = httpMock.expectOne('/api/me/lista-desejos');
    expect(wishlistGet.request.method).toBe('GET');
    wishlistGet.flush({ id: 1, usuarioId: 1, usuarioEmail: 'cliente@xadrez.com', jogos: [], dataCadastro: null });

    await initPromise;

    expect(replaceStateSpy).toHaveBeenCalledWith('/checkout');
    expect(pendingActionService.consume()).toBeNull();
  });

  it('deve favoritar item pendente e direcionar para /lista-desejos após login de CLIENTE', async () => {
    pendingActionService.save({ type: 'ADD_TO_WISHLIST', jogoId: 12 });

    const initPromise = TestBed.runInInjectionContext(() => initializeAppSession());

    httpMock.expectOne('/api/auth/me').flush({
      authenticated: true,
      user: { id: 'sub-1', username: 'cliente@xadrez.com', email: 'cliente@xadrez.com', nome: 'Cliente', roles: ['CLIENTE'] }
    });

    await flushMicrotasks();

    const wishlistPost = httpMock.expectOne('/api/me/lista-desejos/12');
    expect(wishlistPost.request.method).toBe('POST');
    wishlistPost.flush(null, { status: 201, statusText: 'Created' });

    const cartGet = httpMock.expectOne('/api/me/carrinho');
    expect(cartGet.request.method).toBe('GET');
    cartGet.flush({
      itens: [],
      totalItensDistintos: 0,
      totalQuantidade: 0,
      subtotal: 0,
      temIndisponiveis: false,
      expiraEmSegundos: null
    });

    await flushMicrotasks();

    const wishlistGet = httpMock.expectOne('/api/me/lista-desejos');
    expect(wishlistGet.request.method).toBe('GET');
    wishlistGet.flush({
      id: 1,
      usuarioId: 1,
      usuarioEmail: 'cliente@xadrez.com',
      jogos: [{ id: 12, nome: 'Tabuleiro Pro', preco: 350, imagemUrl: null }],
      dataCadastro: null
    });

    await initPromise;

    expect(replaceStateSpy).toHaveBeenCalledWith('/lista-desejos');
    expect(pendingActionService.consume()).toBeNull();
  });

  it('deve descartar ação pendente quando ADMIN faz login ou quando usuário cancela login', async () => {
    pendingActionService.save({ type: 'ADD_TO_CART', jogoId: 5, quantidade: 1 });

    const adminPromise = TestBed.runInInjectionContext(() => initializeAppSession());
    httpMock.expectOne('/api/auth/me').flush({
      authenticated: true,
      user: { id: 'sub-admin', username: 'admin@xadrez.com', roles: ['ADMIN', 'CLIENTE'] }
    });
    await adminPromise;

    expect(replaceStateSpy).not.toHaveBeenCalled();
    expect(pendingActionService.consume()).toBeNull();
    httpMock.expectNone('/api/me/carrinho/itens');

    pendingActionService.save({ type: 'ADD_TO_WISHLIST', jogoId: 8 });

    const anonPromise = TestBed.runInInjectionContext(() => initializeAppSession());
    httpMock.expectOne('/api/auth/me').flush({ authenticated: false, user: null });
    await anonPromise;

    expect(replaceStateSpy).not.toHaveBeenCalled();
    expect(pendingActionService.consume()).toBeNull();
    httpMock.expectNone('/api/me/lista-desejos/8');
  });
});
