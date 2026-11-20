import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { KitPecaRequestDTO, KitPecaResponseDTO } from '../models/kit-peca.model';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class KitPecaService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/admin/kit-peca`;

  findAll(): Observable<KitPecaResponseDTO[]> {
    return this.http.get<KitPecaResponseDTO[]>(this.baseUrl);
  }

  findById(id: number): Observable<KitPecaResponseDTO> {
    return this.http.get<KitPecaResponseDTO>(`${this.baseUrl}/${id}`);
  }

  create(dto: KitPecaRequestDTO): Observable<KitPecaResponseDTO> {
    return this.http.post<KitPecaResponseDTO>(this.baseUrl, dto);
  }

  update(id: number, dto: KitPecaRequestDTO): Observable<void> {
    return this.http.put<void>(`${this.baseUrl}/${id}`, dto);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }

  uploadImagem(id: number, file: File): Observable<KitPecaResponseDTO> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.patch<KitPecaResponseDTO>(`${this.baseUrl}/${id}/imagem`, formData);
  }

  deleteImagem(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}/imagem`);
  }
}
