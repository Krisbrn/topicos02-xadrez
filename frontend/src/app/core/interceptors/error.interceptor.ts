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

      // Se for 422 (Unprocessable Entity), o erro será mapeado diretamente nos campos do formulário reativo
      if (error.status === 422) {
        return throwError(() => error);
      }

      // Em erros 400, 404, 500, etc., exibe o campo 'detail' via MatSnackBar
      let message = 'Ocorreu um erro inesperado na requisição.';
      if (problem && problem.detail) {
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

