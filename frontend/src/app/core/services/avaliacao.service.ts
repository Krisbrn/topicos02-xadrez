import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AvaliacaoAdminResponseDTO,
  AvaliacaoAtualizarPayload,
  AvaliacaoCriarPayload,
  AvaliacaoElegibilidadeDTO,
  AvaliacaoFiltroParams,
  AvaliacaoPaginaDTO,
  AvaliacaoResponseDTO,
  AvaliacaoResumoDTO
} from '../models/avaliacao.model';

@Injectable({
  providedIn: 'root'
})
export class AvaliacaoService {
  private readonly http = inject(HttpClient);
  private readonly clienteBaseUrl = `${environment.apiUrl}/cliente`;
  private readonly meBaseUrl = `${environment.apiUrl}/me/avaliacoes`;
  private readonly adminBaseUrl = `${environment.apiUrl}/admin/avaliacoes`;

  obterResumo(jogoId: number): Observable<AvaliacaoResumoDTO> {
    return this.http.get<AvaliacaoResumoDTO>(
      `${this.clienteBaseUrl}/jogo-xadrez/${jogoId}/avaliacoes/resumo`
    );
  }

  listarPorJogo(
    jogoId: number,
    filtro: AvaliacaoFiltroParams = {}
  ): Observable<AvaliacaoPaginaDTO<AvaliacaoResponseDTO>> {
    let params = new HttpParams()
      .set('page', String(filtro.page ?? 0))
      .set('size', String(filtro.size ?? 10))
      .set('ordenarPor', filtro.ordenarPor ?? 'RECENTES');

    if (filtro.nota != null) {
      params = params.set('nota', String(filtro.nota));
    }
    if (filtro.comFotos) {
      params = params.set('comFotos', 'true');
    }

    return this.http.get<AvaliacaoPaginaDTO<AvaliacaoResponseDTO>>(
      `${this.clienteBaseUrl}/jogo-xadrez/${jogoId}/avaliacoes`,
      { params }
    );
  }

  verificarElegibilidade(jogoId: number): Observable<AvaliacaoElegibilidadeDTO> {
    return this.http.get<AvaliacaoElegibilidadeDTO>(`${this.meBaseUrl}/elegibilidade/${jogoId}`);
  }

  listarMinhas(): Observable<AvaliacaoResponseDTO[]> {
    return this.http.get<AvaliacaoResponseDTO[]>(this.meBaseUrl);
  }

  criar(payload: AvaliacaoCriarPayload): Observable<AvaliacaoResponseDTO> {
    const formData = new FormData();
    formData.append('jogoId', String(payload.jogoId));
    formData.append('nota', String(payload.nota));

    if (payload.titulo?.trim()) {
      formData.append('titulo', payload.titulo.trim());
    }
    if (payload.comentario?.trim()) {
      formData.append('comentario', payload.comentario.trim());
    }
    if (payload.imagens?.length) {
      for (const file of payload.imagens) {
        formData.append('imagens', file, file.name);
      }
    }

    return this.http.post<AvaliacaoResponseDTO>(this.meBaseUrl, formData);
  }

  atualizar(id: number, payload: AvaliacaoAtualizarPayload): Observable<AvaliacaoResponseDTO> {
    const formData = new FormData();
    formData.append('nota', String(payload.nota));

    if (payload.titulo !== undefined && payload.titulo !== null) {
      formData.append('titulo', payload.titulo.trim());
    }
    if (payload.comentario !== undefined && payload.comentario !== null) {
      formData.append('comentario', payload.comentario.trim());
    }
    if (payload.removerImagemIds?.length) {
      for (const imgId of payload.removerImagemIds) {
        formData.append('removerImagemIds', String(imgId));
      }
    }
    if (payload.novasImagens?.length) {
      for (const file of payload.novasImagens) {
        formData.append('imagens', file, file.name);
      }
    }

    return this.http.put<AvaliacaoResponseDTO>(`${this.meBaseUrl}/${id}`, formData);
  }

  excluir(id: number): Observable<void> {
    return this.http.delete<void>(`${this.meBaseUrl}/${id}`);
  }

  listarAdmin(params: {
    jogoId?: number | null;
    nota?: number | null;
    apenasAtivas?: boolean | null;
    page?: number;
    size?: number;
  } = {}): Observable<AvaliacaoPaginaDTO<AvaliacaoAdminResponseDTO>> {
    let httpParams = new HttpParams()
      .set('page', String(params.page ?? 0))
      .set('size', String(params.size ?? 20));

    if (params.jogoId != null) {
      httpParams = httpParams.set('jogoId', String(params.jogoId));
    }
    if (params.nota != null) {
      httpParams = httpParams.set('nota', String(params.nota));
    }
    if (params.apenasAtivas != null) {
      httpParams = httpParams.set('apenasAtivas', String(params.apenasAtivas));
    }

    return this.http.get<AvaliacaoPaginaDTO<AvaliacaoAdminResponseDTO>>(this.adminBaseUrl, {
      params: httpParams
    });
  }

  moderarAdmin(id: number): Observable<void> {
    return this.http.delete<void>(`${this.adminBaseUrl}/${id}`);
  }
}
