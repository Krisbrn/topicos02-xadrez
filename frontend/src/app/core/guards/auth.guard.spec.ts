import { TestBed } from '@angular/core/testing';
import { convertToParamMap, provideRouter, Router, UrlTree } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { vi } from 'vitest';
import { authenticatedGuard, authGuard, customerOnlyGuard, loginGuard } from './auth.guard';
import { AuthService } from '../services/auth.service';

describe('Auth Guards (BFF)', () => {
  let authService: AuthService;
  let router: Router;
  let loginSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), AuthService]
    });

    authService = TestBed.inject(AuthService);
    router = TestBed.inject(Router);
    loginSpy = vi.spyOn(authService, 'login').mockImplementation(() => {});
  });

  const runGuard = (guard: typeof authGuard, queryParams: Record<string, string> = {}) =>
    TestBed.runInInjectionContext(() =>
      guard({ queryParamMap: convertToParamMap(queryParams) } as any, {} as any)
    );

  const serialize = (result: unknown): string | boolean =>
    result instanceof UrlTree ? router.serializeUrl(result) : (result as boolean);

  it('deve iniciar login direto no Keycloak para usuário não autenticado em authGuard e loginGuard', () => {
    authService.clearSession();

    expect(serialize(runGuard(authGuard))).toBe(false);
    expect(serialize(runGuard(loginGuard))).toBe(false);
    expect(loginSpy).toHaveBeenCalledTimes(2);
  });

  it('deve evitar loop em loginGuard redirecionando para / quando houver query param error', () => {
    authService.clearSession();

    expect(serialize(runGuard(loginGuard, { error: 'access_denied' }))).toBe('/');
    expect(loginSpy).not.toHaveBeenCalled();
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

  it('deve permitir qualquer usuário autenticado (CLIENTE ou ADMIN) em authenticatedGuard e iniciar login direto para anônimo', () => {
    authService.clearSession();
    expect(serialize(runGuard(authenticatedGuard))).toBe(false);
    expect(loginSpy).toHaveBeenCalledTimes(1);

    authService.authenticatedSignal.set(true);
    authService.currentUserSignal.set({ username: 'cliente', roles: ['CLIENTE'] });
    expect(serialize(runGuard(authenticatedGuard))).toBe(true);

    authService.currentUserSignal.set({ username: 'admin', roles: ['ADMIN', 'CLIENTE'] });
    expect(serialize(runGuard(authenticatedGuard))).toBe(true);
  });

  it('deve bloquear ADMIN e anônimo em customerOnlyGuard, liberando apenas CLIENTE', () => {
    authService.clearSession();
    expect(serialize(runGuard(customerOnlyGuard))).toBe(false);
    expect(loginSpy).toHaveBeenCalledTimes(1);

    authService.authenticatedSignal.set(true);
    authService.currentUserSignal.set({ username: 'cliente', roles: ['CLIENTE'] });
    expect(serialize(runGuard(customerOnlyGuard))).toBe(true);

    authService.currentUserSignal.set({ username: 'admin', roles: ['ADMIN', 'CLIENTE'] });
    expect(serialize(runGuard(customerOnlyGuard))).toBe('/admin/pedidos');
  });
});
