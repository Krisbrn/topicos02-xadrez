import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { RelogioRequestDTO, RelogioResponseDTO } from '../models/relogio.model';
import { EnumItem } from '../models/peca.model';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class RelogioService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/admin/relogio`;
  private readonly modoTempoUrl = `${environment.apiUrl}/cliente/modo-tempo`;
  private readonly mecanismoUrl = `${environment.apiUrl}/cliente/mecanismo`;

  findAll(): Observable<RelogioResponseDTO[]> {
    return this.http.get<RelogioResponseDTO[]>(this.baseUrl);
  }

  findById(id: number): Observable<RelogioResponseDTO> {
    return this.http.get<RelogioResponseDTO>(`${this.baseUrl}/${id}`);
  }

  create(dto: RelogioRequestDTO): Observable<RelogioResponseDTO> {
    return this.http.post<RelogioResponseDTO>(this.baseUrl, dto);
  }

  update(id: number, dto: RelogioRequestDTO): Observable<void> {
    return this.http.put<void>(`${this.baseUrl}/${id}`, dto);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }

  findModosTempo(): Observable<EnumItem[]> {
    return this.http.get<EnumItem[]>(this.modoTempoUrl);
  }

  findMecanismos(): Observable<EnumItem[]> {
    return this.http.get<EnumItem[]>(this.mecanismoUrl);
  }

  uploadImagem(id: number, file: File): Observable<RelogioResponseDTO> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.patch<RelogioResponseDTO>(`${this.baseUrl}/${id}/imagem`, formData);
  }

  deleteImagem(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}/imagem`);
  }
}

