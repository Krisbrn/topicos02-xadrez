import { FormGroup } from '@angular/forms';
import { ProblemDetails } from '../../core/models/problem-details.model';

/**
 * Mapeia erros de validação RFC 7807 (HTTP 422) diretamente nos campos do FormGroup correspondente.
 * Define o erro { serverError: message } no AbstractControl correspondente.
 * Retorna lista de mensagens não mapeadas (erros globais).
 */
export function applyServerValidationErrors(form: FormGroup, problem?: ProblemDetails | null): string[] {
  if (!problem || !problem.errors || problem.errors.length === 0) {
    return [];
  }

  const unhandledErrors: string[] = [];

  for (const err of problem.errors) {
    if (!err.field) {
      unhandledErrors.push(err.message);
      continue;
    }

    // Procura o controle direto ou por notação de ponto
    const control = form.get(err.field);
    if (control) {
      control.setErrors({ serverError: err.message });
      control.markAsTouched();
    } else {
      unhandledErrors.push(`${err.field}: ${err.message}`);
    }
  }

  return unhandledErrors;
}

