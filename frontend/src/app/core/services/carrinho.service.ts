import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Observable, catchError, finalize, firstValueFrom, of, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  CarrinhoItemDTO,
  CarrinhoItemRequestDTO,
  CarrinhoItemUpdateDTO,
  CarrinhoResponseDTO
} from '../models/carrinho.model';
import { AuthService } from './auth.service';
import { PendingActionService } from './pending-action.service';

const CARRINHO_VAZIO: CarrinhoResponseDTO = {
  itens: [],
  totalItensDistintos: 0,
  totalQuantidade: 0,
  subtotal: 0,
  temIndisponiveis: false,
  expiraEmSegundos: null
};

@Injectable({
  providedIn: 'root'
})
export class CarrinhoService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);
  private readonly pendingActionService = inject(PendingActionService);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);

  private readonly baseUrl = `${environment.apiUrl}/me/carrinho`;

  private readonly carrinhoState = signal<CarrinhoResponseDTO>(CARRINHO_VAZIO);
  private readonly carregandoState = signal<boolean>(false);
  private readonly processandoJogoIdState = signal<number | null>(null);
  private readonly erroState = signal<string | null>(null);

  readonly carrinho = this.carrinhoState.asReadonly();
  readonly carregando = this.carregandoState.asReadonly();
  readonly processandoJogoId = this.processandoJogoIdState.asReadonly();
  readonly erro = this.erroState.asReadonly();

  readonly itens = computed<CarrinhoItemDTO[]>(() => this.carrinhoState().itens);
  readonly totalItensDistintos = computed<number>(() => this.carrinhoState().totalItensDistintos);
  readonly totalQuantidade = computed<number>(() => this.carrinhoState().totalQuantidade);
  readonly subtotal = computed<number>(() => this.carrinhoState().subtotal);
  readonly temIndisponiveis = computed<boolean>(() => this.carrinhoState().temIndisponiveis);
  readonly vazio = computed<boolean>(() => this.carrinhoState().itens.length === 0);

  constructor() {
    // Quando a sessão local é encerrada ou pertence a um ADMIN, limpa apenas o estado em memória
    // sem disparar sincronização ou mutação no Redis.
    effect(() => {
      if (!this.authService.authenticatedSignal() || this.authService.isAdminSignal()) {
        this.limparEstadoLocal();
      }
    });
  }

  async carregarCarrinho(): Promise<CarrinhoResponseDTO> {
    if (!this.authService.isAuthenticated() || this.authService.isAdmin()) {
      this.limparEstadoLocal();
      return CARRINHO_VAZIO;
    }

    this.carregandoState.set(true);
    this.erroState.set(null);

    try {
      const response = await firstValueFrom(this.http.get<CarrinhoResponseDTO>(this.baseUrl));
      const normalized = this.normalize(response);
      this.carrinhoState.set(normalized);
      return normalized;
    } catch (error) {
      console.error('Erro ao carregar carrinho do servidor:', error);
      this.erroState.set('Não foi possível carregar seu carrinho no momento.');
      return this.carrinhoState();
    } finally {
      this.carregandoState.set(false);
    }
  }

  adicionarItem(
    jogoId: number,
    quantidade = 1,
    exibirAcaoVerCarrinho = true
  ): Observable<CarrinhoResponseDTO | null> {
    if (this.authService.isAdmin()) {
      this.limparEstadoLocal();
      return of(null);
    }

    if (!this.authService.isAuthenticated()) {
      this.pendingActionService.save({
        type: 'ADD_TO_CART',
        jogoId,
        quantidade
      });
      this.snackBar.open('Faça login para adicionar produtos ao carrinho.', 'Entrar', {
        duration: 4000,
        horizontalPosition: 'end',
        verticalPosition: 'top'
      });
      this.authService.login();
      return of(null);
    }

    const payload: CarrinhoItemRequestDTO = { jogoId, quantidade };
    this.processandoJogoIdState.set(jogoId);

    return this.http.post<CarrinhoResponseDTO>(`${this.baseUrl}/itens`, payload).pipe(
      tap((response) => {
        this.carrinhoState.set(this.normalize(response));
        const actionLabel = exibirAcaoVerCarrinho ? 'Ver carrinho' : 'Fechar';
        const ref = this.snackBar.open('Produto adicionado ao carrinho!', actionLabel, {
          duration: 3500,
          horizontalPosition: 'end',
          verticalPosition: 'top'
        });
        if (exibirAcaoVerCarrinho) {
          ref.onAction().subscribe(() => {
            this.router.navigate(['/carrinho']);
          });
        }
      }),
      catchError(() => of(null)),
      finalize(() => this.processandoJogoIdState.set(null))
    );
  }

  comprarAgora(jogoId: number, quantidade = 1): Observable<CarrinhoResponseDTO | null> {
    if (this.authService.isAdmin()) {
      this.limparEstadoLocal();
      return of(null);
    }

    if (!this.authService.isAuthenticated()) {
      this.pendingActionService.save({
        type: 'BUY_NOW',
        jogoId,
        quantidade
      });
      this.snackBar.open('Faça login para finalizar sua compra.', 'Entrar', {
        duration: 4000,
        horizontalPosition: 'end',
        verticalPosition: 'top'
      });
      this.authService.login();
      return of(null);
    }

    const payload: CarrinhoItemRequestDTO = { jogoId, quantidade };
    this.processandoJogoIdState.set(jogoId);

    return this.http.post<CarrinhoResponseDTO>(`${this.baseUrl}/itens`, payload).pipe(
      tap((response) => {
        this.carrinhoState.set(this.normalize(response));
        void this.router.navigate(['/checkout']);
      }),
      catchError(() => of(null)),
      finalize(() => this.processandoJogoIdState.set(null))
    );
  }

  atualizarQuantidade(jogoId: number, quantidade: number): Observable<CarrinhoResponseDTO | null> {
    if (this.authService.isAdmin()) {
      this.limparEstadoLocal();
      return of(null);
    }

    if (!this.authService.isAuthenticated()) {
      this.authService.login();
      return of(null);
    }

    const payload: CarrinhoItemUpdateDTO = { quantidade };
    this.processandoJogoIdState.set(jogoId);

    return this.http.put<CarrinhoResponseDTO>(`${this.baseUrl}/itens/${jogoId}`, payload).pipe(
      tap((response) => {
        this.carrinhoState.set(this.normalize(response));
      }),
      catchError(() => of(null)),
      finalize(() => this.processandoJogoIdState.set(null))
    );
  }

  removerItem(jogoId: number): Observable<CarrinhoResponseDTO | null> {
    if (this.authService.isAdmin()) {
      this.limparEstadoLocal();
      return of(null);
    }

    if (!this.authService.isAuthenticated()) {
      this.authService.login();
      return of(null);
    }

    this.processandoJogoIdState.set(jogoId);

    return this.http.delete<CarrinhoResponseDTO>(`${this.baseUrl}/itens/${jogoId}`).pipe(
      tap((response) => {
        this.carrinhoState.set(this.normalize(response));
        this.snackBar.open('Item removido do carrinho.', 'Fechar', {
          duration: 2500,
          horizontalPosition: 'end',
          verticalPosition: 'top'
        });
      }),
      catchError(() => of(null)),
      finalize(() => this.processandoJogoIdState.set(null))
    );
  }

  limparCarrinho(): Observable<boolean> {
    if (this.authService.isAdmin()) {
      this.limparEstadoLocal();
      return of(false);
    }

    if (!this.authService.isAuthenticated()) {
      this.authService.login();
      return of(false);
    }

    this.carregandoState.set(true);

    return this.http.delete<void>(this.baseUrl).pipe(
      tap(() => {
        this.carrinhoState.set(CARRINHO_VAZIO);
        this.snackBar.open('Carrinho esvaziado com sucesso.', 'Fechar', {
          duration: 2500,
          horizontalPosition: 'end',
          verticalPosition: 'top'
        });
      }),
      catchError(() => of(false as unknown as void)),
      finalize(() => this.carregandoState.set(false))
    ) as unknown as Observable<boolean>;
  }

  limparEstadoLocal(): void {
    this.carrinhoState.set(CARRINHO_VAZIO);
    this.erroState.set(null);
    this.processandoJogoIdState.set(null);
  }

  quantidadeNoCarrinho(jogoId: number): number {
    const item = this.carrinhoState().itens.find((i) => i.jogoId === jogoId);
    return item ? item.quantidade : 0;
  }

  private normalize(response: CarrinhoResponseDTO | null | undefined): CarrinhoResponseDTO {
    if (!response) {
      return CARRINHO_VAZIO;
    }
    return {
      itens: Array.isArray(response.itens) ? response.itens : [],
      totalItensDistintos: response.totalItensDistintos ?? 0,
      totalQuantidade: response.totalQuantidade ?? 0,
      subtotal: response.subtotal ?? 0,
      temIndisponiveis: Boolean(response.temIndisponiveis),
      expiraEmSegundos: response.expiraEmSegundos ?? null
    };
  }
}
