import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { JogoXadrezRequestDTO, JogoXadrezResponseDTO } from '../models/jogo-xadrez.model';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class JogoXadrezService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/admin/jogo-xadrez`;

  findAll(): Observable<JogoXadrezResponseDTO[]> {
    return this.http.get<JogoXadrezResponseDTO[]>(this.baseUrl);
  }

  findById(id: number): Observable<JogoXadrezResponseDTO> {
    return this.http.get<JogoXadrezResponseDTO>(`${this.baseUrl}/${id}`);
  }

  create(dto: JogoXadrezRequestDTO): Observable<JogoXadrezResponseDTO> {
    return this.http.post<JogoXadrezResponseDTO>(this.baseUrl, dto);
  }

  update(id: number, dto: JogoXadrezRequestDTO): Observable<void> {
    return this.http.put<void>(`${this.baseUrl}/${id}`, dto);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }

  uploadImagem(id: number, file: File): Observable<JogoXadrezResponseDTO> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.patch<JogoXadrezResponseDTO>(`${this.baseUrl}/${id}/imagem`, formData);
  }

  deleteImagem(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}/imagem`);
  }
}
