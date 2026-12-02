import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  CheckoutPreviewDTO,
  CheckoutRequestDTO,
  CheckoutResponseDTO
} from '../models/checkout.model';
import { CarrinhoService } from './carrinho.service';

@Injectable({
  providedIn: 'root'
})
export class CheckoutService {
  private readonly http = inject(HttpClient);
  private readonly carrinhoService = inject(CarrinhoService);
  private readonly baseUrl = `${environment.apiUrl}/me/carrinho/checkout`;

  preview(cupomCodigo?: string | null): Observable<CheckoutPreviewDTO> {
    let params = new HttpParams();
    const codigoLimpo = cupomCodigo?.trim();
    if (codigoLimpo) {
      params = params.set('cupomCodigo', codigoLimpo);
    }
    return this.http.get<CheckoutPreviewDTO>(`${this.baseUrl}/preview`, { params });
  }

  finalizar(dto: CheckoutRequestDTO): Observable<CheckoutResponseDTO> {
    return this.http.post<CheckoutResponseDTO>(this.baseUrl, dto).pipe(
      tap(() => {
        this.carrinhoService.limparEstadoLocal();
      })
    );
  }
}
