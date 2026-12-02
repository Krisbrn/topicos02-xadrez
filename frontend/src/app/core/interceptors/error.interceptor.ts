import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { catchError, throwError } from 'rxjs';
import { ProblemDetails } from '../models/problem-details.model';

function isProblemDetails(payload: unknown): payload is ProblemDetails {
  return (
    typeof payload === 'object' &&
    payload !== null &&
    'detail' in payload &&
    typeof (payload as ProblemDetails).detail === 'string'
  );
}

function formatErrorIdSuffix(errorId?: string): string {
  if (!errorId || !errorId.trim()) {
    return '';
  }
  const shortId = errorId.trim().slice(0, 8);
  return ` (Ref: ${shortId})`;
}

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const snackBar = inject(MatSnackBar);

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      const problem = isProblemDetails(error.error) ? error.error : undefined;

      // 422 (Validation Error) é mapeado diretamente nos campos do formulário reativo
      // 401/499 (Sessão ausente/expirada) é tratado pelo authInterceptor redirecionando para /login
      if (error.status === 422 || error.status === 401 || error.status === 499) {
        return throwError(() => error);
      }

      let message = 'Ocorreu um erro inesperado na requisição.';

      if (error.status === 0) {
        message = 'Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.';
      } else if (error.status === 403) {
        message = 'Você não tem permissão para executar esta ação.';
      } else if (error.status === 409) {
        message = problem?.detail || 'Conflito ao salvar os dados. Verifique se já existe um registro igual.';
      } else if (error.status === 503 || error.status === 504) {
        message =
          problem?.detail ||
          'O serviço está temporariamente indisponível. Tente novamente em instantes.';
      } else if (error.status >= 500) {
        const base =
          problem?.detail ||
          'Ocorreu um erro interno no servidor. Tente novamente em instantes.';
        message = `${base}${formatErrorIdSuffix(problem?.errorId)}`;
      } else if (problem?.detail) {
        message = problem.detail;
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
