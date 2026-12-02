import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { MatSnackBar } from '@angular/material/snack-bar';
import { vi } from 'vitest';
import { errorInterceptor } from './error.interceptor';
import { ProblemDetails } from '../models/problem-details.model';

describe('errorInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let snackBarMock: { open: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    snackBarMock = {
      open: vi.fn()
    };

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
        { provide: MatSnackBar, useValue: snackBarMock }
      ]
    });

    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('não deve abrir snackBar para 422, 401 ou 499', () => {
    for (const status of [422, 401, 499]) {
      http.get(`/api/test/${status}`).subscribe({ error: () => {} });
      const req = httpMock.expectOne(`/api/test/${status}`);
      req.flush({ status, detail: 'Ignorado pelo interceptor' }, { status, statusText: 'Err' });
    }

    expect(snackBarMock.open).not.toHaveBeenCalled();
  });

  it('deve exibir mensagem de conexão para status 0', () => {
    http.get('/api/offline').subscribe({ error: () => {} });
    const req = httpMock.expectOne('/api/offline');
    req.error(new ProgressEvent('error'));

    expect(snackBarMock.open).toHaveBeenCalledWith(
      'Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.',
      'Fechar',
      expect.any(Object)
    );
  });

  it('deve exibir detail de ProblemDetails em 409 Conflict', () => {
    const problem: ProblemDetails = {
      status: 409,
      code: 'DB_UNIQUE_VIOLATION',
      detail: 'Já existe um cupom cadastrado com este código.'
    };

    http.post('/api/admin/cupom', {}).subscribe({ error: () => {} });
    const req = httpMock.expectOne('/api/admin/cupom');
    req.flush(problem, { status: 409, statusText: 'Conflict' });

    expect(snackBarMock.open).toHaveBeenCalledWith(
      'Já existe um cupom cadastrado com este código.',
      'Fechar',
      expect.any(Object)
    );
  });

  it('deve exibir mensagem amigável em 503 Service Unavailable', () => {
    const problem: ProblemDetails = {
      status: 503,
      code: 'DB_UNAVAILABLE',
      detail: 'O serviço de dados está temporariamente indisponível. Tente novamente em instantes.'
    };

    http.get('/api/me/carrinho').subscribe({ error: () => {} });
    const req = httpMock.expectOne('/api/me/carrinho');
    req.flush(problem, { status: 503, statusText: 'Service Unavailable' });

    expect(snackBarMock.open).toHaveBeenCalledWith(
      'O serviço de dados está temporariamente indisponível. Tente novamente em instantes.',
      'Fechar',
      expect.any(Object)
    );
  });

  it('deve incluir código curto de rastreio (errorId) em 500 Internal Server Error', () => {
    const problem: ProblemDetails = {
      status: 500,
      code: 'INTERNAL_SERVER_ERROR',
      errorId: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
      detail: 'Ocorreu um erro interno inesperado.'
    };

    http.get('/api/admin/pedidos').subscribe({ error: () => {} });
    const req = httpMock.expectOne('/api/admin/pedidos');
    req.flush(problem, { status: 500, statusText: 'Internal Server Error' });

    expect(snackBarMock.open).toHaveBeenCalledWith(
      'Ocorreu um erro interno inesperado. (Ref: a1b2c3d4)',
      'Fechar',
      expect.any(Object)
    );
  });

  it('nunca deve exibir HTML bruto ou stack trace no snackBar em resposta 500 não padronizada', () => {
    http.get('/api/admin/pedidos').subscribe({ error: () => {} });
    const req = httpMock.expectOne('/api/admin/pedidos');
    req.flush('<html><body><h1>Internal Server Error</h1><pre>org.hibernate.SQLGrammarException</pre></body></html>', {
      status: 500,
      statusText: 'Internal Server Error'
    });

    const displayedMessage = snackBarMock.open.mock.calls[0][0] as string;
    expect(displayedMessage).toBe('Ocorreu um erro interno no servidor. Tente novamente em instantes.');
    expect(displayedMessage).not.toContain('<html>');
    expect(displayedMessage).not.toContain('hibernate');
  });
});
