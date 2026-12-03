import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  EnderecoDTO,
  EnderecoRequestDTO,
  MePerfilDTO,
  UsuarioPerfilUpdateDTO
} from '../models/checkout.model';
import { PedidoResponseDTO } from '../models/pedido.model';
import { PagamentoResponseDTO } from '../models/pagamento.model';
import { AuthService } from './auth.service';

@Injectable({
  providedIn: 'root'
})
export class MeService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);
  private readonly baseUrl = `${environment.apiUrl}/me`;

  private blockIfAdmin<T>(): Observable<T> | null {
    if (this.authService.isAdmin()) {
      return throwError(
        () => new Error('Operações pessoais de compra não estão disponíveis para administradores.')
      );
    }
    return null;
  }

  obterMeuPerfil(): Observable<MePerfilDTO> {
    return this.blockIfAdmin<MePerfilDTO>() ?? this.http.get<MePerfilDTO>(this.baseUrl);
  }

  atualizarMeuPerfil(dto: UsuarioPerfilUpdateDTO): Observable<void> {
    return this.blockIfAdmin<void>() ?? this.http.put<void>(`${this.baseUrl}/perfil`, dto);
  }

  listarMeusEnderecos(): Observable<EnderecoDTO[]> {
    return this.blockIfAdmin<EnderecoDTO[]>() ?? this.http.get<EnderecoDTO[]>(`${this.baseUrl}/enderecos`);
  }

  criarEndereco(dto: EnderecoRequestDTO): Observable<EnderecoDTO> {
    return this.blockIfAdmin<EnderecoDTO>() ?? this.http.post<EnderecoDTO>(`${this.baseUrl}/enderecos`, dto);
  }

  atualizarEndereco(id: number, dto: EnderecoRequestDTO): Observable<void> {
    return this.blockIfAdmin<void>() ?? this.http.put<void>(`${this.baseUrl}/enderecos/${id}`, dto);
  }

  removerEndereco(id: number): Observable<void> {
    return this.blockIfAdmin<void>() ?? this.http.delete<void>(`${this.baseUrl}/enderecos/${id}`);
  }

  listarMeusPedidos(page = 0, size = 20): Observable<PedidoResponseDTO[]> {
    const blocked = this.blockIfAdmin<PedidoResponseDTO[]>();
    if (blocked) {
      return blocked;
    }
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<PedidoResponseDTO[]>(`${this.baseUrl}/pedidos`, { params });
  }

  obterMeuPedido(id: number): Observable<PedidoResponseDTO> {
    return this.blockIfAdmin<PedidoResponseDTO>() ?? this.http.get<PedidoResponseDTO>(`${this.baseUrl}/pedidos/${id}`);
  }

  obterPagamentoDoPedido(idPedido: number): Observable<PagamentoResponseDTO> {
    return (
      this.blockIfAdmin<PagamentoResponseDTO>() ??
      this.http.get<PagamentoResponseDTO>(`${this.baseUrl}/pedidos/${idPedido}/pagamento`)
    );
  }

  cancelarMeuPedido(id: number): Observable<void> {
    return this.blockIfAdmin<void>() ?? this.http.post<void>(`${this.baseUrl}/pedidos/${id}/cancelar`, {});
  }
}
