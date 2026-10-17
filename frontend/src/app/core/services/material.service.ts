import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { MaterialAdminResponseDTO, MaterialRequestDTO } from '../models/material.model';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class MaterialService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/admin/material`;

  findAll(): Observable<MaterialAdminResponseDTO[]> {
    return this.http.get<MaterialAdminResponseDTO[]>(this.baseUrl);
  }

  findById(id: number): Observable<MaterialAdminResponseDTO> {
    return this.http.get<MaterialAdminResponseDTO>(`${this.baseUrl}/${id}`);
  }

  create(dto: MaterialRequestDTO): Observable<MaterialAdminResponseDTO> {
    return this.http.post<MaterialAdminResponseDTO>(this.baseUrl, dto);
  }

  update(id: number, dto: MaterialRequestDTO): Observable<void> {
    return this.http.put<void>(`${this.baseUrl}/${id}`, dto);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}

