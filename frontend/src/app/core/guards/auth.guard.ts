import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

/**
 * Protege as rotas administrativas (/admin/**):
 * - Redireciona usuários não autenticados para '/login'.
 * - Exige a role 'ADMIN' (fornecida pelo backend via /api/auth/me).
 * - Redireciona usuários autenticados sem 'ADMIN' (ex.: 'CLIENTE') para a Home Page ('/').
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

  return router.createUrlTree(['/']);
};

/**
 * Protege rotas exclusivas de usuários autenticados:
 * - Permite qualquer perfil autenticado ('CLIENTE' ou 'ADMIN').
 * - Redireciona visitantes não autenticados para '/login'.
 */
export const authenticatedGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (authService.isAuthenticated()) {
    return true;
  }

  return router.createUrlTree(['/login']);
};

/**
 * Protege rotas exclusivas de fluxo de compra/cliente (/carrinho, /checkout, /meus-pedidos/**):
 * - Redireciona visitantes não autenticados para '/login'.
 * - Bloqueia usuários com papel 'ADMIN' (segregação de funções), redirecionando para '/admin/pedidos'.
 * - Permite apenas clientes autenticados sem papel administrativo.
 */
export const customerOnlyGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (!authService.isAuthenticated()) {
    return router.createUrlTree(['/login']);
  }

  if (authService.isAdmin()) {
    return router.createUrlTree(['/admin/pedidos']);
  }

  return true;
};

/**
 * Evita que usuários já autenticados permaneçam na tela '/login':
 * - Role 'ADMIN' -> '/admin/pedidos'
 * - Demais perfis (ex.: 'CLIENTE') -> '/' (Home Page pública)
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

  return router.createUrlTree(['/']);
};
