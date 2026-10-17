import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { from, switchMap } from 'rxjs';
import { AuthService } from '../services/auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);

  // Ignora requisições que já possuem Authorization ou são para endpoints externos (Keycloak token / ViaCEP)
  if (
    req.headers.has('Authorization') ||
    req.url.includes('/protocol/openid-connect/') ||
    req.url.includes('viacep.com.br')
  ) {
    return next(req);
  }

  return from(authService.getValidToken()).pipe(
    switchMap((token) => {
      if (token) {
        const cloned = req.clone({
          setHeaders: {
            Authorization: `Bearer ${token}`
          }
        });
        return next(cloned);
      }
      return next(req);
    })
  );
};

