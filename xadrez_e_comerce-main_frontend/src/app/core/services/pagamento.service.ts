import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams, HttpResponse } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { PagamentoPageResult, PagamentoResponseDTO } from '../models/pagamento.model';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class PagamentoService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/admin/pagamentos`;

  findAll(page = 0, pageSize = 10): Observable<PagamentoPageResult> {
    const params = new HttpParams()
      .set('page', page.toString())
      .set('pageSize', pageSize.toString());

    return this.http.get<PagamentoResponseDTO[]>(this.baseUrl, {
      params,
      observe: 'response'
    }).pipe(
      map((res: HttpResponse<PagamentoResponseDTO[]>) => {
        const totalCountHeader = res.headers.get('X-Total-Count');
        const pageHeader = res.headers.get('X-Page');
        const pageSizeHeader = res.headers.get('X-Page-Size');

        return {
          items: res.body || [],
          totalCount: totalCountHeader ? parseInt(totalCountHeader, 10) : (res.body ? res.body.length : 0),
          page: pageHeader ? parseInt(pageHeader, 10) : page,
          pageSize: pageSizeHeader ? parseInt(pageSizeHeader, 10) : pageSize
        };
      })
    );
  }

  simularConfirmacao(pedidoId: number): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/pedidos/${pedidoId}/simular-confirmar`, {});
  }

  simularRecusa(pedidoId: number): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/pedidos/${pedidoId}/simular-recusar`, {});
  }

  simularEstorno(pedidoId: number): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/pedidos/${pedidoId}/simular-estornar`, {});
  }
}

