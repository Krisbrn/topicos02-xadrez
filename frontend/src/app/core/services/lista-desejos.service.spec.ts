import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { EMPTY } from 'rxjs';
import { vi } from 'vitest';

import { ListaDesejosService } from './lista-desejos.service';
import { AuthService } from './auth.service';
import { PendingActionService } from './pending-action.service';
import { ListaDesejosResponseDTO } from '../models/lista-desejos.model';

const SAMPLE_WISHLIST: ListaDesejosResponseDTO = {
  id: 10,
  usuarioId: 1,
  usuarioEmail: 'cliente@xadrez.com',
  jogos: [
    {
      id: 1,
      nome: 'Jogo Clássico Madeira',
      preco: 449.9,
      imagemUrl: '/cliente/jogo-xadrez/1/imagem'
    }
  ],
  dataCadastro: '2026-12-03T10:00:00'
};

describe('ListaDesejosService', () => {
  let service: ListaDesejosService;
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
        ListaDesejosService,
        { provide: MatSnackBar, useValue: { open: snackBarOpenSpy } }
      ]
    });

    service = TestBed.inject(ListaDesejosService);
    authService = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    httpMock.verify();
    window.sessionStorage.clear();
  });

  it('deve carregar lista de desejos para cliente autenticado', async () => {
    authService.authenticatedSignal.set(true);
    authService.currentUserSignal.set({ username: 'cliente', roles: ['CLIENTE'] });

    const promise = service.carregarLista();
    const req = httpMock.expectOne('/api/me/lista-desejos');
    expect(req.request.method).toBe('GET');
    req.flush(SAMPLE_WISHLIST);

    const result = await promise;
    expect(result.jogos.length).toBe(1);
    expect(service.totalItens()).toBe(1);
    expect(service.isFavorito(1)).toBe(true);
    expect(service.isFavorito(99)).toBe(false);
  });

  it('deve salvar intenção pendente e iniciar login direto no Keycloak ao tentar favoritar sem autenticação', () => {
    authService.clearSession();
    const loginSpy = vi.spyOn(authService, 'login').mockImplementation(() => {});
    const pendingActionService = TestBed.inject(PendingActionService);

    let resultado: boolean | undefined;
    service.adicionar(1).subscribe((ok) => (resultado = ok));

    expect(resultado).toBe(false);
    expect(loginSpy).toHaveBeenCalledTimes(1);
    expect(snackBarOpenSpy).toHaveBeenCalled();
    expect(pendingActionService.consume()).toEqual({
      type: 'ADD_TO_WISHLIST',
      jogoId: 1
    });
  });

  it('deve adicionar e remover item da lista de desejos', () => {
    authService.authenticatedSignal.set(true);
    authService.currentUserSignal.set({ username: 'cliente', roles: ['CLIENTE'] });

    let added = false;
    service.adicionar(1).subscribe((ok) => (added = ok));

    const postReq = httpMock.expectOne('/api/me/lista-desejos/1');
    expect(postReq.request.method).toBe('POST');
    postReq.flush(null, { status: 201, statusText: 'Created' });

    const getReq = httpMock.expectOne('/api/me/lista-desejos');
    expect(getReq.request.method).toBe('GET');
    getReq.flush(SAMPLE_WISHLIST);

    expect(added).toBe(true);
    expect(service.isFavorito(1)).toBe(true);

    let removed = false;
    service.remover(1).subscribe((ok) => (removed = ok));

    const delReq = httpMock.expectOne('/api/me/lista-desejos/1');
    expect(delReq.request.method).toBe('DELETE');
    delReq.flush(null, { status: 204, statusText: 'No Content' });

    expect(removed).toBe(true);
    expect(service.isFavorito(1)).toBe(false);
    expect(service.vazia()).toBe(true);
  });
});
