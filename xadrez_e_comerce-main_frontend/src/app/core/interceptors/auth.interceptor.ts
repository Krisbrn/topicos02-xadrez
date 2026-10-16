import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const token = authService.token;

  // Não injeta token se a requisição já tiver cabeçalho de autorização ou for para o endpoint de token do Keycloak
  if (token && !req.headers.has('Authorization') && !req.url.includes('/protocol/openid-connect/token')) {
    const cloned = req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`
      }
    });
    return next(cloned);
  }

  return next(req);
};

