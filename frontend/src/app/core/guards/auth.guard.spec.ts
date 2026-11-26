import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, UrlTree } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { authGuard, emObrasGuard, loginGuard, rootRedirectGuard } from './auth.guard';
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

  it('deve redirecionar usuário não autenticado para /login em authGuard, rootRedirectGuard e emObrasGuard', () => {
    authService.clearSession();

    expect(serialize(runGuard(authGuard))).toBe('/login');
    expect(serialize(runGuard(rootRedirectGuard))).toBe('/login');
    expect(serialize(runGuard(emObrasGuard))).toBe('/login');
    expect(serialize(runGuard(loginGuard))).toBe(true);
  });

  it('deve permitir ADMIN em /admin e redirecioná-lo de /, /login e /em-obras para /admin/pedidos', () => {
    authService.authenticatedSignal.set(true);
    authService.currentUserSignal.set({ username: 'admin', roles: ['ADMIN', 'CLIENTE'] });

    expect(serialize(runGuard(authGuard))).toBe(true);
    expect(serialize(runGuard(rootRedirectGuard))).toBe('/admin/pedidos');
    expect(serialize(runGuard(emObrasGuard))).toBe('/admin/pedidos');
    expect(serialize(runGuard(loginGuard))).toBe('/admin/pedidos');
  });

  it('deve redirecionar CLIENTE para /em-obras e permitir acesso a /em-obras', () => {
    authService.authenticatedSignal.set(true);
    authService.currentUserSignal.set({ username: 'cliente', roles: ['CLIENTE'] });

    expect(serialize(runGuard(authGuard))).toBe('/em-obras');
    expect(serialize(runGuard(rootRedirectGuard))).toBe('/em-obras');
    expect(serialize(runGuard(emObrasGuard))).toBe(true);
    expect(serialize(runGuard(loginGuard))).toBe('/em-obras');
  });
});
