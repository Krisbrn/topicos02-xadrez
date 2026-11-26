import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { environment } from '../../../environments/environment';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  // Ignora chamadas para serviços externos (ex.: ViaCEP)
  if (req.url.includes('viacep.com.br') || !req.url.startsWith(environment.apiUrl)) {
    return next(req);
  }

  const cloned = req.clone({
    withCredentials: true,
    setHeaders: {
      'X-Requested-With': 'XMLHttpRequest'
    }
  });

  return next(cloned).pipe(
    catchError((error: HttpErrorResponse) => {
      const isAuthCheck = req.url.endsWith('/auth/me');

      if ((error.status === 401 || error.status === 499) && !isAuthCheck) {
        authService.clearSession();
        if (!router.url.startsWith('/login')) {
          router.navigate(['/login'], { queryParams: { expired: 'true' } });
        }
      }

      return throwError(() => error);
    })
  );
};
