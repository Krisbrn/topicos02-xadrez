import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { PedidoResponseDTO, PedidoStatus } from '../models/pedido.model';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class PedidoService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/admin/pedidos`;

  findAll(page = 0, size = 10): Observable<PedidoResponseDTO[]> {
    const params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());

    return this.http.get<PedidoResponseDTO[]>(this.baseUrl, { params });
  }

  findById(id: number): Observable<PedidoResponseDTO> {
    return this.http.get<PedidoResponseDTO>(`${this.baseUrl}/${id}`);
  }

  updateStatus(id: number, status: PedidoStatus): Observable<PedidoResponseDTO> {
    return this.http.patch<PedidoResponseDTO>(`${this.baseUrl}/${id}/status`, { status });
  }
}

