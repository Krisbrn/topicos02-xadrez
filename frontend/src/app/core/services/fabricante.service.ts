import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { FabricanteRequestDTO, FabricanteResponseDTO } from '../models/fabricante.model';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class FabricanteService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/admin/fabricante`;

  findAll(): Observable<FabricanteResponseDTO[]> {
    return this.http.get<FabricanteResponseDTO[]>(this.baseUrl);
  }

  findByNome(nome: string): Observable<FabricanteResponseDTO[]> {
    return this.http.get<FabricanteResponseDTO[]>(`${this.baseUrl}/find/nome/${encodeURIComponent(nome)}`);
  }

  findById(id: number): Observable<FabricanteResponseDTO> {
    return this.http.get<FabricanteResponseDTO>(`${this.baseUrl}/${id}`);
  }

  create(dto: FabricanteRequestDTO): Observable<FabricanteResponseDTO> {
    return this.http.post<FabricanteResponseDTO>(this.baseUrl, dto);
  }

  update(id: number, dto: FabricanteRequestDTO): Observable<void> {
    return this.http.put<void>(`${this.baseUrl}/${id}`, dto);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}

