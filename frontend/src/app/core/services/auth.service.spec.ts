import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AuthService } from './auth.service';

describe('AuthService (BFF)', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), AuthService]
    });

    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('deve autenticar e popular usuário/roles quando /api/auth/me retornar autenticado', async () => {
    const initPromise = service.init();

    const req = httpMock.expectOne('/api/auth/me');
    expect(req.request.method).toBe('GET');
    req.flush({
      authenticated: true,
      user: {
        id: 'kc-1',
        username: 'admin',
        email: 'admin@xadrez.com',
        nome: 'Administrador',
        roles: ['ADMIN', 'CLIENTE']
      }
    });

    const authenticated = await initPromise;
    expect(authenticated).toBe(true);
    expect(service.isAuthenticated()).toBe(true);
    expect(service.user?.nome).toBe('Administrador');
    expect(service.hasRole('ADMIN')).toBe(true);
    expect(service.hasRole('CLIENTE')).toBe(true);
    expect(service.hasRole('OUTRA')).toBe(false);
  });

  it('deve limpar sessão quando /api/auth/me retornar authenticated=false', async () => {
    const initPromise = service.init();

    const req = httpMock.expectOne('/api/auth/me');
    req.flush({
      authenticated: false,
      user: null
    });

    const authenticated = await initPromise;
    expect(authenticated).toBe(false);
    expect(service.isAuthenticated()).toBe(false);
    expect(service.user).toBeNull();
    expect(service.getRoles()).toEqual([]);
  });

  it('deve tratar erro de rede em init() retornando false e limpando sessão', async () => {
    const initPromise = service.init();

    const req = httpMock.expectOne('/api/auth/me');
    req.flush('Backend indisponível', { status: 503, statusText: 'Service Unavailable' });

    const authenticated = await initPromise;
    expect(authenticated).toBe(false);
    expect(service.isAuthenticated()).toBe(false);
    expect(service.user).toBeNull();
  });

  it('deve limpar sinais ao chamar clearSession()', () => {
    service.authenticatedSignal.set(true);
    service.currentUserSignal.set({ username: 'admin', roles: ['ADMIN'] });

    service.clearSession();

    expect(service.isAuthenticated()).toBe(false);
    expect(service.user).toBeNull();
    expect(service.hasRole('ADMIN')).toBe(false);
  });

  it('deve montar URLs corretas para login tradicional e login social com Google', () => {
    expect(service.getLoginUrl()).toBe('/api/auth/login');
    expect(service.getLoginUrl('google')).toBe('/api/auth/login?kc_idp_hint=google');
  });

  it('deve consultar /api/auth/providers e retornar googleEnabled=true quando habilitado', async () => {
    const providersPromise = service.getProviders();

    const req = httpMock.expectOne('/api/auth/providers');
    expect(req.request.method).toBe('GET');
    req.flush({ googleEnabled: true });

    const providers = await providersPromise;
    expect(providers).toEqual({ googleEnabled: true });
  });

  it('deve retornar googleEnabled=false em caso de falha ao consultar /api/auth/providers', async () => {
    const providersPromise = service.getProviders();

    const req = httpMock.expectOne('/api/auth/providers');
    req.flush('Erro interno', { status: 503, statusText: 'Service Unavailable' });

    const providers = await providersPromise;
    expect(providers).toEqual({ googleEnabled: false });
  });
});
