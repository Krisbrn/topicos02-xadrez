import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';
import { vi } from 'vitest';
import { authInterceptor } from './auth.interceptor';
import { AuthService } from '../services/auth.service';

describe('authInterceptor (BFF)', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let authService: AuthService;
  let router: Router;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        AuthService
      ]
    });

    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
    authService = TestBed.inject(AuthService);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('deve enviar withCredentials=true e X-Requested-With para chamadas /api/**', () => {
    http.get('/api/admin/pedidos').subscribe();

    const req = httpMock.expectOne('/api/admin/pedidos');
    expect(req.request.withCredentials).toBe(true);
    expect(req.request.headers.get('X-Requested-With')).toBe('XMLHttpRequest');
    req.flush([]);
  });

  it('não deve anexar credenciais em chamadas externas (ViaCEP)', () => {
    http.get('https://viacep.com.br/ws/01001000/json/').subscribe();

    const req = httpMock.expectOne('https://viacep.com.br/ws/01001000/json/');
    expect(req.request.withCredentials).toBe(false);
    expect(req.request.headers.has('X-Requested-With')).toBe(false);
    req.flush({});
  });

  it('deve limpar sessão e redirecionar para /login?expired=true em 401/499', () => {
    const clearSpy = vi.spyOn(authService, 'clearSession');
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    let receivedStatus: number | undefined;
    http.get('/api/admin/pedidos').subscribe({
      error: (err) => {
        receivedStatus = err.status;
      }
    });

    const req = httpMock.expectOne('/api/admin/pedidos');
    req.flush('Session expired', { status: 499, statusText: 'OIDC Session Expired' });

    expect(receivedStatus).toBe(499);
    expect(clearSpy).toHaveBeenCalledTimes(1);
    expect(navigateSpy).toHaveBeenCalledWith(['/login'], { queryParams: { expired: 'true' } });
  });

  it('não deve redirecionar se a chamada que falhou for /api/auth/me', () => {
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    http.get('/api/auth/me').subscribe({ error: () => {} });

    const req = httpMock.expectOne('/api/auth/me');
    req.flush('Unauthorized', { status: 401, statusText: 'Unauthorized' });

    expect(navigateSpy).not.toHaveBeenCalled();
  });
});
