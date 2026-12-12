import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Observable, catchError, finalize, firstValueFrom, map, of, switchMap, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { JogoDesejoDTO, ListaDesejosResponseDTO } from '../models/lista-desejos.model';
import { AuthService } from './auth.service';
import { PendingActionService } from './pending-action.service';

const LISTA_VAZIA: ListaDesejosResponseDTO = {
  id: null,
  usuarioId: null,
  usuarioEmail: null,
  jogos: [],
  dataCadastro: null
};

@Injectable({
  providedIn: 'root'
})
export class ListaDesejosService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);
  private readonly pendingActionService = inject(PendingActionService);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);

  private readonly baseUrl = `${environment.apiUrl}/me/lista-desejos`;

  private readonly listaState = signal<ListaDesejosResponseDTO>(LISTA_VAZIA);
  private readonly carregandoState = signal<boolean>(false);
  private readonly processandoJogoIdState = signal<number | null>(null);
  private readonly erroState = signal<string | null>(null);

  readonly lista = this.listaState.asReadonly();
  readonly carregando = this.carregandoState.asReadonly();
  readonly processandoJogoId = this.processandoJogoIdState.asReadonly();
  readonly erro = this.erroState.asReadonly();

  readonly jogos = computed<JogoDesejoDTO[]>(() => this.listaState().jogos);
  readonly totalItens = computed<number>(() => this.listaState().jogos.length);
  readonly vazia = computed<boolean>(() => this.listaState().jogos.length === 0);
  readonly idsFavoritos = computed<Set<number>>(
    () => new Set(this.listaState().jogos.map((jogo) => jogo.id))
  );

  constructor() {
    effect(() => {
      if (!this.authService.authenticatedSignal() || this.authService.isAdminSignal()) {
        this.limparEstadoLocal();
      }
    });
  }

  isFavorito(jogoId: number): boolean {
    return this.idsFavoritos().has(jogoId);
  }

  async carregarLista(): Promise<ListaDesejosResponseDTO> {
    if (!this.authService.isAuthenticated() || this.authService.isAdmin()) {
      this.limparEstadoLocal();
      return LISTA_VAZIA;
    }

    this.carregandoState.set(true);
    this.erroState.set(null);

    try {
      const response = await firstValueFrom(this.http.get<ListaDesejosResponseDTO>(this.baseUrl));
      const normalized = this.normalize(response);
      this.listaState.set(normalized);
      return normalized;
    } catch (error) {
      console.error('Erro ao carregar lista de desejos:', error);
      this.erroState.set('Não foi possível carregar sua lista de desejos no momento.');
      return this.listaState();
    } finally {
      this.carregandoState.set(false);
    }
  }

  adicionar(jogoId: number, exibirAcaoVerFavoritos = true): Observable<boolean> {
    if (this.authService.isAdmin()) {
      this.limparEstadoLocal();
      return of(false);
    }

    if (!this.authService.isAuthenticated()) {
      this.pendingActionService.save({
        type: 'ADD_TO_WISHLIST',
        jogoId
      });
      this.snackBar.open('Faça login para salvar produtos na sua lista de desejos.', 'Entrar', {
        duration: 4000,
        horizontalPosition: 'end',
        verticalPosition: 'top'
      });
      this.authService.login();
      return of(false);
    }

    this.processandoJogoIdState.set(jogoId);

    return this.http.post<void>(`${this.baseUrl}/${jogoId}`, {}).pipe(
      switchMap(() => this.http.get<ListaDesejosResponseDTO>(this.baseUrl)),
      tap((response) => {
        this.listaState.set(this.normalize(response));
        const actionLabel = exibirAcaoVerFavoritos ? 'Ver favoritos' : 'Fechar';
        const ref = this.snackBar.open('Produto salvo na sua lista de desejos!', actionLabel, {
          duration: 3500,
          horizontalPosition: 'end',
          verticalPosition: 'top'
        });
        if (exibirAcaoVerFavoritos) {
          ref.onAction().subscribe(() => {
            this.router.navigate(['/lista-desejos']);
          });
        }
      }),
      map(() => true),
      catchError(() => of(false)),
      finalize(() => this.processandoJogoIdState.set(null))
    );
  }

  remover(jogoId: number): Observable<boolean> {
    if (this.authService.isAdmin()) {
      this.limparEstadoLocal();
      return of(false);
    }

    if (!this.authService.isAuthenticated()) {
      this.authService.login();
      return of(false);
    }

    this.processandoJogoIdState.set(jogoId);

    return this.http.delete<void>(`${this.baseUrl}/${jogoId}`).pipe(
      tap(() => {
        const atual = this.listaState();
        this.listaState.set({
          ...atual,
          jogos: atual.jogos.filter((jogo) => jogo.id !== jogoId)
        });
        this.snackBar.open('Produto removido da lista de desejos.', 'Fechar', {
          duration: 2500,
          horizontalPosition: 'end',
          verticalPosition: 'top'
        });
      }),
      map(() => true),
      catchError(() => of(false)),
      finalize(() => this.processandoJogoIdState.set(null))
    );
  }

  alternar(jogoId: number): Observable<boolean> {
    if (this.isFavorito(jogoId)) {
      return this.remover(jogoId);
    }
    return this.adicionar(jogoId);
  }

  limparEstadoLocal(): void {
    this.listaState.set(LISTA_VAZIA);
    this.erroState.set(null);
    this.processandoJogoIdState.set(null);
  }

  private normalize(response: ListaDesejosResponseDTO | null | undefined): ListaDesejosResponseDTO {
    if (!response) {
      return LISTA_VAZIA;
    }
    return {
      id: response.id ?? null,
      usuarioId: response.usuarioId ?? null,
      usuarioEmail: response.usuarioEmail ?? null,
      jogos: Array.isArray(response.jogos) ? response.jogos : [],
      dataCadastro: response.dataCadastro ?? null
    };
  }
}
