import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { UsuarioResponseDTO } from '../models/usuario.model';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class UsuarioService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/admin/usuarios`;

  findAll(): Observable<UsuarioResponseDTO[]> {
    return this.http.get<UsuarioResponseDTO[]>(this.baseUrl);
  }

  findById(id: number | string): Observable<UsuarioResponseDTO> {
    return this.http.get<UsuarioResponseDTO>(`${this.baseUrl}/${id}`);
  }

  promote(identificador: number | string): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/${identificador}/promover`, {});
  }

  demote(identificador: number | string): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/${identificador}/remover`, {});
  }

  delete(identificador: number | string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${identificador}`);
  }
}

