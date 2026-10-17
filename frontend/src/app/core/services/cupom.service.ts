import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { CupomDescontoRequestDTO, CupomDescontoResponseDTO } from '../models/cupom.model';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class CupomService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/admin/cupom`;

  findAll(): Observable<CupomDescontoResponseDTO[]> {
    return this.http.get<CupomDescontoResponseDTO[]>(this.baseUrl);
  }

  findById(id: number): Observable<CupomDescontoResponseDTO> {
    return this.http.get<CupomDescontoResponseDTO>(`${this.baseUrl}/${id}`);
  }

  create(dto: CupomDescontoRequestDTO): Observable<CupomDescontoResponseDTO> {
    return this.http.post<CupomDescontoResponseDTO>(this.baseUrl, dto);
  }

  update(id: number, dto: CupomDescontoRequestDTO): Observable<void> {
    return this.http.put<void>(`${this.baseUrl}/${id}`, dto);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}

