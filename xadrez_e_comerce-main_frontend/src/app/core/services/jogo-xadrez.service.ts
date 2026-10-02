import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { JogoXadrez } from '../models/jogo-xadrez.model';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class JogoXadrezService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/admin/jogo-xadrez`;

  findAll(): Observable<JogoXadrez[]> {
    return this.http.get<JogoXadrez[]>(this.baseUrl);
  }

  findById(id: number): Observable<JogoXadrez> {
    return this.http.get<JogoXadrez>(`${this.baseUrl}/${id}`);
  }

  create(jogo: JogoXadrez): Observable<JogoXadrez> {
    return this.http.post<JogoXadrez>(this.baseUrl, jogo);
  }

  update(id: number, jogo: JogoXadrez): Observable<void> {
    return this.http.put<void>(`${this.baseUrl}/${id}`, jogo);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}

