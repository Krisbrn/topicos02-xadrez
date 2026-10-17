import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

/**
 * Protege as rotas administrativas (/admin/**):
 * - Redireciona usuários não autenticados para o login do Keycloak.
 * - Exige a role 'ADMIN' (extraída de realm_access.roles).
 * - Redireciona usuários sem 'ADMIN' (ex: 'CLIENTE') para '/em-obras'.
 */
export const authGuard: CanActivateFn = async (_route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (!authService.isAuthenticated()) {
    const redirectUri =
      typeof window !== 'undefined' ? `${window.location.origin}${state.url}` : undefined;
    await authService.loginWithKeycloak(redirectUri);
    return false;
  }

  if (authService.hasRole('ADMIN')) {
    return true;
  }

  return router.createUrlTree(['/em-obras']);
};

/**
 * Avalia a rota raiz ('/') e redireciona automaticamente conforme a role no Keycloak:
 * - Role 'ADMIN' -> '/admin/pedidos'
 * - Role 'CLIENTE' (ou sem 'ADMIN') -> '/em-obras'
 */
export const rootRedirectGuard: CanActivateFn = async (_route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (!authService.isAuthenticated()) {
    const redirectUri =
      typeof window !== 'undefined' ? `${window.location.origin}${state.url}` : undefined;
    await authService.loginWithKeycloak(redirectUri);
    return false;
  }

  if (authService.hasRole('ADMIN')) {
    return router.createUrlTree(['/admin/pedidos']);
  }

  return router.createUrlTree(['/em-obras']);
};

/**
 * Protege a rota '/em-obras':
 * - Garante que o usuário esteja autenticado no Keycloak.
 * - Caso um usuário 'ADMIN' acesse '/em-obras', redireciona para o painel '/admin/pedidos'.
 */
export const emObrasGuard: CanActivateFn = async (_route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (!authService.isAuthenticated()) {
    const redirectUri =
      typeof window !== 'undefined' ? `${window.location.origin}${state.url}` : undefined;
    await authService.loginWithKeycloak(redirectUri);
    return false;
  }

  if (authService.hasRole('ADMIN')) {
    return router.createUrlTree(['/admin/pedidos']);
  }

  return true;
};
