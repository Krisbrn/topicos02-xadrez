import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { KitPecaRequest, KitPecaResponse, FabricanteResponse, PecaResponse } from '../models/kit-peca.model';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class KitPecaService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/admin/kit-peca`;
  private readonly fabricanteUrl = `${environment.apiUrl}/admin/fabricante`;
  private readonly pecaUrl = `${environment.apiUrl}/admin/peca`;

  findAll(): Observable<KitPecaResponse[]> {
    return this.http.get<KitPecaResponse[]>(this.baseUrl);
  }

  findById(id: number): Observable<KitPecaResponse> {
    return this.http.get<KitPecaResponse>(`${this.baseUrl}/${id}`);
  }

  create(kit: KitPecaRequest): Observable<KitPecaResponse> {
    return this.http.post<KitPecaResponse>(this.baseUrl, kit);
  }

  update(id: number, kit: KitPecaRequest): Observable<void> {
    return this.http.put<void>(`${this.baseUrl}/${id}`, kit);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }

  findFabricantes(): Observable<FabricanteResponse[]> {
    return this.http.get<FabricanteResponse[]>(this.fabricanteUrl);
  }

  findPecas(): Observable<PecaResponse[]> {
    return this.http.get<PecaResponse[]>(this.pecaUrl);
  }
}
