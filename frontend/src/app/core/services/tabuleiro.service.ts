import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { TabuleiroRequestDTO, TabuleiroResponseDTO } from '../models/tabuleiro.model';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class TabuleiroService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/admin/tabuleiro`;

  findAll(): Observable<TabuleiroResponseDTO[]> {
    return this.http.get<TabuleiroResponseDTO[]>(this.baseUrl);
  }

  findById(id: number): Observable<TabuleiroResponseDTO> {
    return this.http.get<TabuleiroResponseDTO>(`${this.baseUrl}/${id}`);
  }

  create(dto: TabuleiroRequestDTO): Observable<TabuleiroResponseDTO> {
    return this.http.post<TabuleiroResponseDTO>(this.baseUrl, dto);
  }

  update(id: number, dto: TabuleiroRequestDTO): Observable<void> {
    return this.http.put<void>(`${this.baseUrl}/${id}`, dto);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }

  uploadImagem(id: number, file: File): Observable<TabuleiroResponseDTO> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.patch<TabuleiroResponseDTO>(`${this.baseUrl}/${id}/imagem`, formData);
  }

  deleteImagem(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}/imagem`);
  }
}

