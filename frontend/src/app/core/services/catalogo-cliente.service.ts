import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  FabricanteClienteDTO,
  JogoXadrezClienteDTO,
  MaterialClienteDTO
} from '../models/catalogo-cliente.model';
import { TemaClienteDTO } from '../models/tema.model';

@Injectable({
  providedIn: 'root'
})
export class CatalogoClienteService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/cliente`;

  findAllJogos(): Observable<JogoXadrezClienteDTO[]> {
    return this.http.get<JogoXadrezClienteDTO[]>(`${this.baseUrl}/jogo-xadrez`);
  }

  findJogoById(id: number): Observable<JogoXadrezClienteDTO> {
    return this.http.get<JogoXadrezClienteDTO>(`${this.baseUrl}/jogo-xadrez/${id}`);
  }

  findAllTemas(): Observable<TemaClienteDTO[]> {
    return this.http.get<TemaClienteDTO[]>(`${this.baseUrl}/tema`);
  }

  findTemaBySlug(slug: string): Observable<TemaClienteDTO> {
    return this.http.get<TemaClienteDTO>(`${this.baseUrl}/tema/${encodeURIComponent(slug)}`);
  }

  findJogosByTemaSlug(slug: string): Observable<JogoXadrezClienteDTO[]> {
    return this.http.get<JogoXadrezClienteDTO[]>(
      `${this.baseUrl}/tema/${encodeURIComponent(slug)}/jogos`
    );
  }

  findAllMateriais(): Observable<MaterialClienteDTO[]> {
    return this.http.get<MaterialClienteDTO[]>(`${this.baseUrl}/material`);
  }

  findAllFabricantes(): Observable<FabricanteClienteDTO[]> {
    return this.http.get<FabricanteClienteDTO[]>(`${this.baseUrl}/fabricante`);
  }
}
