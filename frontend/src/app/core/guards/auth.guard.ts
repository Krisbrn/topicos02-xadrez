import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

/**
 * Protege as rotas administrativas (/admin/**):
 * - Redireciona usuários não autenticados para '/login'.
 * - Exige a role 'ADMIN' (fornecida pelo backend via /api/auth/me).
 * - Redireciona usuários autenticados sem 'ADMIN' (ex.: 'CLIENTE') para '/em-obras'.
 */
export const authGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (!authService.isAuthenticated()) {
    return router.createUrlTree(['/login']);
  }

  if (authService.hasRole('ADMIN')) {
    return true;
  }

  return router.createUrlTree(['/em-obras']);
};

/**
 * Avalia a rota raiz ('/') e redireciona conforme o estado da sessão BFF:
 * - Não autenticado -> '/login'
 * - Role 'ADMIN' -> '/admin/pedidos'
 * - Demais perfis (ex.: 'CLIENTE') -> '/em-obras'
 */
export const rootRedirectGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (!authService.isAuthenticated()) {
    return router.createUrlTree(['/login']);
  }

  if (authService.hasRole('ADMIN')) {
    return router.createUrlTree(['/admin/pedidos']);
  }

  return router.createUrlTree(['/em-obras']);
};

/**
 * Protege a rota '/em-obras':
 * - Redireciona não autenticados para '/login'.
 * - Redireciona usuários 'ADMIN' para '/admin/pedidos'.
 */
export const emObrasGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (!authService.isAuthenticated()) {
    return router.createUrlTree(['/login']);
  }

  if (authService.hasRole('ADMIN')) {
    return router.createUrlTree(['/admin/pedidos']);
  }

  return true;
};

/**
 * Evita que usuários já autenticados permaneçam na tela '/login':
 * - Role 'ADMIN' -> '/admin/pedidos'
 * - Demais perfis -> '/em-obras'
 */
export const loginGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (!authService.isAuthenticated()) {
    return true;
  }

  if (authService.hasRole('ADMIN')) {
    return router.createUrlTree(['/admin/pedidos']);
  }

  return router.createUrlTree(['/em-obras']);
};
