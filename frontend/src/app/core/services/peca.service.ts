import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { EnumItem, PecaRequestDTO, PecaResponseDTO } from '../models/peca.model';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class PecaService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/admin/peca`;
  private readonly corUrl = `${environment.apiUrl}/cliente/cor`;
  private readonly tipoPecaUrl = `${environment.apiUrl}/cliente/tipo-peca`;

  findAll(): Observable<PecaResponseDTO[]> {
    return this.http.get<PecaResponseDTO[]>(this.baseUrl);
  }

  findById(id: number): Observable<PecaResponseDTO> {
    return this.http.get<PecaResponseDTO>(`${this.baseUrl}/${id}`);
  }

  create(dto: PecaRequestDTO): Observable<PecaResponseDTO> {
    return this.http.post<PecaResponseDTO>(this.baseUrl, dto);
  }

  update(id: number, dto: PecaRequestDTO): Observable<void> {
    return this.http.put<void>(`${this.baseUrl}/${id}`, dto);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }

  findCores(): Observable<EnumItem[]> {
    return this.http.get<EnumItem[]>(this.corUrl);
  }

  findTipos(): Observable<EnumItem[]> {
    return this.http.get<EnumItem[]>(this.tipoPecaUrl);
  }

  uploadImagem(id: number, file: File): Observable<PecaResponseDTO> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.patch<PecaResponseDTO>(`${this.baseUrl}/${id}/imagem`, formData);
  }

  deleteImagem(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}/imagem`);
  }
}

