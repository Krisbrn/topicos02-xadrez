import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { catchError, throwError } from 'rxjs';
import { ProblemDetails } from '../models/problem-details.model';

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const snackBar = inject(MatSnackBar);

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      const problem = error.error as ProblemDetails | undefined;

      // 422 (Validation Error) é mapeado diretamente nos campos do formulário reativo
      // 401/499 (Sessão ausente/expirada) é tratado pelo authInterceptor redirecionando para /login
      if (error.status === 422 || error.status === 401 || error.status === 499) {
        return throwError(() => error);
      }

      let message = 'Ocorreu um erro inesperado na requisição.';
      if (error.status === 403) {
        message = 'Você não tem permissão para executar esta ação.';
      } else if (problem && problem.detail) {
        message = problem.detail;
      } else if (error.error && typeof error.error === 'string') {
        message = error.error;
      } else if (error.message) {
        message = error.message;
      }

      snackBar.open(message, 'Fechar', {
        duration: 5000,
        horizontalPosition: 'end',
        verticalPosition: 'top'
      });

      return throwError(() => error);
    })
  );
};
