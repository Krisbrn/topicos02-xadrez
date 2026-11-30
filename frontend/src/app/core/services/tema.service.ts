import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { TemaRequestDTO, TemaResponseDTO } from '../models/tema.model';

@Injectable({
  providedIn: 'root'
})
export class TemaService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/admin/tema`;

  findAll(incluirExcluidos = false): Observable<TemaResponseDTO[]> {
    const params = new HttpParams().set('incluirExcluidos', String(incluirExcluidos));
    return this.http.get<TemaResponseDTO[]>(this.baseUrl, { params });
  }

  findById(id: number): Observable<TemaResponseDTO> {
    return this.http.get<TemaResponseDTO>(`${this.baseUrl}/${id}`);
  }

  create(dto: TemaRequestDTO): Observable<TemaResponseDTO> {
    return this.http.post<TemaResponseDTO>(this.baseUrl, dto);
  }

  update(id: number, dto: TemaRequestDTO): Observable<void> {
    return this.http.put<void>(`${this.baseUrl}/${id}`, dto);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }

  restaurar(id: number): Observable<TemaResponseDTO> {
    return this.http.patch<TemaResponseDTO>(`${this.baseUrl}/${id}/restaurar`, {});
  }

  uploadImagem(id: number, file: File): Observable<TemaResponseDTO> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.patch<TemaResponseDTO>(`${this.baseUrl}/${id}/imagem`, formData);
  }

  deleteImagem(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}/imagem`);
  }
}
