import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { DashboardAdminResponseDTO } from '../models/dashboard.model';

@Injectable({
  providedIn: 'root'
})
export class DashboardService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/admin/dashboard`;

  obterResumo(dias = 30): Observable<DashboardAdminResponseDTO> {
    const params = new HttpParams().set('dias', dias);
    return this.http.get<DashboardAdminResponseDTO>(this.baseUrl, { params });
  }
}
