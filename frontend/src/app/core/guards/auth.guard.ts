import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

/**
 * Protege as rotas administrativas (/admin/**):
 * - Inicia o fluxo direto de login no Keycloak (/api/auth/login) para usuários não autenticados.
 * - Exige a role 'ADMIN' (fornecida pelo backend via /api/auth/me).
 * - Redireciona usuários autenticados sem 'ADMIN' (ex.: 'CLIENTE') para a Home Page ('/').
 */
export const authGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (!authService.isAuthenticated()) {
    authService.login();
    return false;
  }

  if (authService.hasRole('ADMIN')) {
    return true;
  }

  return router.createUrlTree(['/']);
};

/**
 * Protege rotas exclusivas de usuários autenticados:
 * - Permite qualquer perfil autenticado ('CLIENTE' ou 'ADMIN').
 * - Inicia o fluxo direto de login no Keycloak para visitantes não autenticados.
 */
export const authenticatedGuard: CanActivateFn = () => {
  const authService = inject(AuthService);

  if (authService.isAuthenticated()) {
    return true;
  }

  authService.login();
  return false;
};

/**
 * Protege rotas exclusivas de fluxo de compra/cliente (/carrinho, /checkout, /meus-pedidos/**):
 * - Inicia o fluxo direto de login no Keycloak para visitantes não autenticados.
 * - Bloqueia usuários com papel 'ADMIN' (segregação de funções), redirecionando para '/admin/pedidos'.
 * - Permite apenas clientes autenticados sem papel administrativo.
 */
export const customerOnlyGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (!authService.isAuthenticated()) {
    authService.login();
    return false;
  }

  if (authService.isAdmin()) {
    return router.createUrlTree(['/admin/pedidos']);
  }

  return true;
};

/**
 * Compatibilidade para acessos diretos à rota '/login' (sem tela intermediária):
 * - Role 'ADMIN' -> '/admin/pedidos'
 * - Demais perfis autenticados -> '/'
 * - Retorno de erro/cancelamento OIDC (?error=...) -> '/' (evita loop de redirecionamento)
 * - Visitante anônimo -> redireciona direto para /api/auth/login (Keycloak)
 */
export const loginGuard: CanActivateFn = (route) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (authService.isAuthenticated()) {
    if (authService.hasRole('ADMIN')) {
      return router.createUrlTree(['/admin/pedidos']);
    }
    return router.createUrlTree(['/']);
  }

  if (route?.queryParamMap?.has('error')) {
    return router.createUrlTree(['/']);
  }

  authService.login();
  return false;
};
