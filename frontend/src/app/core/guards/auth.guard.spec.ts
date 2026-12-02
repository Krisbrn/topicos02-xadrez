import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, UrlTree } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { authenticatedGuard, authGuard, customerOnlyGuard, loginGuard } from './auth.guard';
import { AuthService } from '../services/auth.service';

describe('Auth Guards (BFF)', () => {
  let authService: AuthService;
  let router: Router;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), AuthService]
    });

    authService = TestBed.inject(AuthService);
    router = TestBed.inject(Router);
  });

  const runGuard = (guard: typeof authGuard) =>
    TestBed.runInInjectionContext(() => guard({} as any, {} as any));

  const serialize = (result: unknown): string | boolean =>
    result instanceof UrlTree ? router.serializeUrl(result) : (result as boolean);

  it('deve redirecionar usuário não autenticado para /login em authGuard e liberar loginGuard', () => {
    authService.clearSession();

    expect(serialize(runGuard(authGuard))).toBe('/login');
    expect(serialize(runGuard(loginGuard))).toBe(true);
  });

  it('deve permitir ADMIN em /admin e redirecioná-lo de /login para /admin/pedidos', () => {
    authService.authenticatedSignal.set(true);
    authService.currentUserSignal.set({ username: 'admin', roles: ['ADMIN', 'CLIENTE'] });

    expect(serialize(runGuard(authGuard))).toBe(true);
    expect(serialize(runGuard(loginGuard))).toBe('/admin/pedidos');
  });

  it('deve redirecionar CLIENTE para a Home Page pública (/) em authGuard e loginGuard', () => {
    authService.authenticatedSignal.set(true);
    authService.currentUserSignal.set({ username: 'cliente', roles: ['CLIENTE'] });

    expect(serialize(runGuard(authGuard))).toBe('/');
    expect(serialize(runGuard(loginGuard))).toBe('/');
  });

  it('deve permitir qualquer usuário autenticado (CLIENTE ou ADMIN) em authenticatedGuard e redirecionar anônimo para /login', () => {
    authService.clearSession();
    expect(serialize(runGuard(authenticatedGuard))).toBe('/login');

    authService.authenticatedSignal.set(true);
    authService.currentUserSignal.set({ username: 'cliente', roles: ['CLIENTE'] });
    expect(serialize(runGuard(authenticatedGuard))).toBe(true);

    authService.currentUserSignal.set({ username: 'admin', roles: ['ADMIN', 'CLIENTE'] });
    expect(serialize(runGuard(authenticatedGuard))).toBe(true);
  });

  it('deve bloquear ADMIN e anônimo em customerOnlyGuard, liberando apenas CLIENTE', () => {
    authService.clearSession();
    expect(serialize(runGuard(customerOnlyGuard))).toBe('/login');

    authService.authenticatedSignal.set(true);
    authService.currentUserSignal.set({ username: 'cliente', roles: ['CLIENTE'] });
    expect(serialize(runGuard(customerOnlyGuard))).toBe(true);

    authService.currentUserSignal.set({ username: 'admin', roles: ['ADMIN', 'CLIENTE'] });
    expect(serialize(runGuard(customerOnlyGuard))).toBe('/admin/pedidos');
  });
});
