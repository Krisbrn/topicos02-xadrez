import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { ViaCepResponse } from '../models/viacep.model';

@Injectable({
  providedIn: 'root'
})
export class CepService {
  private readonly http = inject(HttpClient);
  private readonly viacepUrl = 'https://viacep.com.br/ws';

  buscarCep(cep: string): Observable<ViaCepResponse | null> {
    if (!cep) {
      return of(null);
    }

    const cepLimpo = cep.replace(/\D/g, '');
    if (cepLimpo.length !== 8) {
      return of(null);
    }

    return this.http.get<ViaCepResponse>(`${this.viacepUrl}/${cepLimpo}/json/`).pipe(
      map((response) => {
        if (response && (response.erro === true || response.erro === 'true')) {
          return null;
        }
        return response;
      }),
      catchError((error) => {
        console.error('Erro ao consultar ViaCEP', error);
        return of(null);
      })
    );
  }
}
