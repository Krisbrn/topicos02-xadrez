import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  EnderecoDTO,
  EnderecoRequestDTO,
  MePerfilDTO,
  UsuarioPerfilUpdateDTO
} from '../models/checkout.model';
import { PedidoResponseDTO } from '../models/pedido.model';
import { PagamentoResponseDTO } from '../models/pagamento.model';

@Injectable({
  providedIn: 'root'
})
export class MeService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/me`;

  obterMeuPerfil(): Observable<MePerfilDTO> {
    return this.http.get<MePerfilDTO>(this.baseUrl);
  }

  atualizarMeuPerfil(dto: UsuarioPerfilUpdateDTO): Observable<void> {
    return this.http.put<void>(`${this.baseUrl}/perfil`, dto);
  }

  listarMeusEnderecos(): Observable<EnderecoDTO[]> {
    return this.http.get<EnderecoDTO[]>(`${this.baseUrl}/enderecos`);
  }

  criarEndereco(dto: EnderecoRequestDTO): Observable<EnderecoDTO> {
    return this.http.post<EnderecoDTO>(`${this.baseUrl}/enderecos`, dto);
  }

  removerEndereco(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/enderecos/${id}`);
  }

  listarMeusPedidos(page = 0, size = 20): Observable<PedidoResponseDTO[]> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<PedidoResponseDTO[]>(`${this.baseUrl}/pedidos`, { params });
  }

  obterMeuPedido(id: number): Observable<PedidoResponseDTO> {
    return this.http.get<PedidoResponseDTO>(`${this.baseUrl}/pedidos/${id}`);
  }

  obterPagamentoDoPedido(idPedido: number): Observable<PagamentoResponseDTO> {
    return this.http.get<PagamentoResponseDTO>(`${this.baseUrl}/pedidos/${idPedido}/pagamento`);
  }

  cancelarMeuPedido(id: number): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/pedidos/${id}/cancelar`, {});
  }
}
