import {
  Component,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
  inject,
  signal
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { catchError, finalize, forkJoin, of } from 'rxjs';

import {
  AvaliacaoElegibilidadeDTO,
  AvaliacaoOrdenacao,
  AvaliacaoResponseDTO,
  AvaliacaoResumoDTO
} from '../../../../core/models/avaliacao.model';
import { AvaliacaoService } from '../../../../core/services/avaliacao.service';
import { AuthService } from '../../../../core/services/auth.service';
import { StarRatingComponent } from '../../../../shared/components/star-rating/star-rating.component';
import { AvaliacoesResumoComponent } from '../avaliacoes-resumo/avaliacoes-resumo.component';
import {
  AvaliacaoFormDialogComponent,
  AvaliacaoFormDialogData
} from '../avaliacao-form-dialog/avaliacao-form-dialog.component';
import {
  ConfirmDialogComponent,
  ConfirmDialogData
} from '../../../../shared/components/confirm-dialog/confirm-dialog.component';
import {
  ImagePreviewDialogComponent,
  ImagePreviewDialogData
} from '../../../../shared/components/image-preview-dialog/image-preview-dialog.component';
import { resolveImageUrl } from '../../../../shared/utils/image-url.utils';

@Component({
  selector: 'app-avaliacoes-section',
  standalone: true,
  imports: [
    CommonModule,
    MatButtonModule,
    MatIconModule,
    MatCardModule,
    MatSelectModule,
    MatFormFieldModule,
    MatProgressSpinnerModule,
    MatDialogModule,
    StarRatingComponent,
    AvaliacoesResumoComponent
  ],
  template: `
    <section id="avaliacoes" class="reviews-section">
      <div class="section-top">
        <div>
          <h2 class="section-title">Opiniões sobre o produto</h2>
          <p class="section-subtitle">Avaliações reais de clientes com compra verificada.</p>
        </div>

        <div class="cta-area">
          @if (!authService.isAuthenticated()) {
            <button mat-stroked-button color="primary" type="button" (click)="authService.login()">
              <mat-icon matButtonIcon>login</mat-icon>
              <span>Entrar para avaliar</span>
            </button>
          } @else if (!authService.isAdmin()) {
            @if (elegibilidade(); as eleg) {
              @if (eleg.podeAvaliar) {
                <button mat-flat-button color="primary" type="button" (click)="abrirModalAvaliacao(null)">
                  <mat-icon matButtonIcon>rate_review</mat-icon>
                  <span>Escrever avaliação</span>
                </button>
              } @else if (eleg.jaAvaliou && eleg.avaliacaoExistente) {
                <div class="own-review-actions">
                  <button
                    mat-stroked-button
                    color="primary"
                    type="button"
                    (click)="abrirModalAvaliacao(eleg.avaliacaoExistente)"
                  >
                    <mat-icon matButtonIcon>edit</mat-icon>
                    <span>Editar minha avaliação</span>
                  </button>
                  <button
                    mat-stroked-button
                    color="warn"
                    type="button"
                    (click)="confirmarExclusao(eleg.avaliacaoExistente)"
                  >
                    <mat-icon matButtonIcon>delete_outline</mat-icon>
                    <span>Excluir</span>
                  </button>
                </div>
              }
            }
          }
        </div>
      </div>

      @if (authService.isAuthenticated() && !authService.isAdmin() && elegibilidade(); as eleg) {
        @if (!eleg.podeAvaliar && !eleg.avaliacaoExistente && eleg.motivo) {
          <div class="eligibility-banner">
            <mat-icon>info_outline</mat-icon>
            <span>{{ eleg.motivo }}</span>
          </div>
        }
      }

      @if (carregandoResumo()) {
        <div class="state-box">
          <mat-spinner diameter="36"></mat-spinner>
          <p>Carregando avaliações...</p>
        </div>
      } @else if (erro()) {
        <mat-card class="state-box" appearance="outlined">
          <mat-icon class="state-icon">cloud_off</mat-icon>
          <h3>Não foi possível carregar as avaliações</h3>
          <p>{{ erro() }}</p>
          <button mat-flat-button color="primary" type="button" (click)="recarregarTudo()">
            <mat-icon matButtonIcon>refresh</mat-icon>
            <span>Tentar novamente</span>
          </button>
        </mat-card>
      } @else {
        @if (resumo(); as res) {
          <app-avaliacoes-resumo
            [resumo]="res"
            [notaSelecionada]="filtroNota()"
            (notaSelecionadaChange)="selecionarNota($event)"
          ></app-avaliacoes-resumo>

          @if (res.totalAvaliacoes > 0) {
            <div class="filters-bar">
              <div class="filter-pills">
                <button
                  type="button"
                  class="filter-pill"
                  [class.active]="filtroNota() === null && !apenasComFotos()"
                  (click)="limparFiltros()"
                >
                  Todas ({{ res.totalAvaliacoes }})
                </button>

                <button
                  type="button"
                  class="filter-pill"
                  [class.active]="apenasComFotos()"
                  [disabled]="res.totalComFotos === 0 && !apenasComFotos()"
                  (click)="toggleComFotos()"
                >
                  <mat-icon>photo_camera</mat-icon>
                  <span>Com fotos ({{ res.totalComFotos }})</span>
                </button>

                @if (filtroNota() !== null) {
                  <button
                    type="button"
                    class="filter-pill active"
                    (click)="selecionarNota(null)"
                  >
                    <span>{{ filtroNota() }} estrelas</span>
                    <mat-icon>close</mat-icon>
                  </button>
                }
              </div>

              <mat-form-field appearance="outline" class="sort-select" subscriptSizing="dynamic">
                <mat-label>Ordenar por</mat-label>
                <mat-select [value]="ordenarPor()" (selectionChange)="alterarOrdenacao($event.value)">
                  <mat-option value="RECENTES">Mais recentes</mat-option>
                  <mat-option value="MAIOR_NOTA">Maior nota</mat-option>
                  <mat-option value="MENOR_NOTA">Menor nota</mat-option>
                </mat-select>
              </mat-form-field>
            </div>
          }
        }

        @if (carregandoLista()) {
          <div class="state-box compact">
            <mat-spinner diameter="30"></mat-spinner>
            <p>Atualizando lista de avaliações...</p>
          </div>
        } @else if (avaliacoes().length === 0) {
          <mat-card class="empty-box" appearance="outlined">
            <mat-icon class="empty-icon">rate_review</mat-icon>
            @if (filtroNota() !== null || apenasComFotos()) {
              <h3>Nenhuma avaliação encontrada para este filtro</h3>
              <p>Limpe os filtros para visualizar todas as opiniões deste produto.</p>
              <button mat-stroked-button color="primary" type="button" (click)="limparFiltros()">
                Mostrar todas as avaliações
              </button>
            } @else {
              <h3>Este produto ainda não possui avaliações</h3>
              <p>Assim que um pedido for entregue, o comprador poderá compartilhar sua experiência e fotos.</p>
            }
          </mat-card>
        } @else {
          <div class="reviews-list">
            @for (av of avaliacoes(); track av.id) {
              <article class="review-card">
                <div class="review-header">
                  <div class="review-meta-left">
                    <app-star-rating [value]="av.nota" [readonly]="true" size="sm"></app-star-rating>
                    <span class="author-name">{{ av.autorNome }}</span>
                    @if (av.compraVerificada) {
                      <span class="verified-pill">
                        <mat-icon>verified</mat-icon>
                        <span>Compra verificada</span>
                      </span>
                    }
                  </div>
                  <span class="review-date">{{ av.dataCadastro | date: 'dd/MM/yyyy' }}</span>
                </div>

                @if (av.titulo) {
                  <h3 class="review-title">{{ av.titulo }}</h3>
                }

                @if (av.comentario) {
                  <p class="review-comment">{{ av.comentario }}</p>
                }

                @if (av.imagens.length > 0) {
                  <div class="review-photos">
                    @for (img of av.imagens; track img.id; let idx = $index) {
                      <button
                        type="button"
                        class="photo-thumb-btn"
                        (click)="abrirGaleria(av, idx)"
                        [attr.aria-label]="'Ampliar foto ' + (idx + 1) + ' da avaliação de ' + av.autorNome"
                      >
                        <img
                          [src]="resolverUrl(img.url)"
                          [alt]="'Foto ' + (idx + 1) + ' enviada por ' + av.autorNome"
                        />
                      </button>
                    }
                  </div>
                }
              </article>
            }
          </div>

          @if (paginaAtual() + 1 < totalPaginas()) {
            <div class="load-more-row">
              <button
                mat-stroked-button
                color="primary"
                type="button"
                [disabled]="carregandoMais()"
                (click)="carregarMais()"
              >
                @if (!carregandoMais()) {
                  <mat-icon matButtonIcon>expand_more</mat-icon>
                }
                @if (carregandoMais()) {
                  <mat-spinner diameter="18"></mat-spinner>
                  <span>Carregando...</span>
                } @else {
                  <span>Ver mais avaliações ({{ avaliacoes().length }} de {{ totalElementos() }})</span>
                }
              </button>
            </div>
          }
        }
      }
    </section>
  `,
  styles: [`
    .reviews-section {
      display: flex;
      flex-direction: column;
      gap: 20px;
      scroll-margin-top: 88px;
    }

    .section-top {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      flex-wrap: wrap;
      gap: 16px;
    }

    .section-title {
      margin: 0;
      font-size: 1.45rem;
      font-weight: 700;
      color: #0f172a;
    }

    .section-subtitle {
      margin: 4px 0 0;
      font-size: 0.9rem;
      color: #64748b;
    }

    .own-review-actions {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
    }

    .eligibility-banner {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 10px 14px;
      border-radius: 10px;
      background-color: #f8fafc;
      border: 1px solid #cbd5e1;
      color: #475569;
      font-size: 0.86rem;
    }

    .eligibility-banner mat-icon {
      font-size: 18px;
      width: 18px;
      height: 18px;
      color: #0284c7;
      flex-shrink: 0;
    }

    .filters-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 12px;
    }

    .filter-pills {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }

    .filter-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 7px 14px;
      border-radius: 999px;
      border: 1px solid #cbd5e1;
      background-color: #ffffff;
      color: #334155;
      font-size: 0.84rem;
      font-weight: 500;
      cursor: pointer;
      transition: all 0.15s ease;
    }

    .filter-pill mat-icon {
      font-size: 16px;
      width: 16px;
      height: 16px;
    }

    .filter-pill:hover:not(:disabled) {
      border-color: #0284c7;
      color: #0284c7;
    }

    .filter-pill.active {
      background-color: #0284c7;
      border-color: #0284c7;
      color: #ffffff;
    }

    .filter-pill:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }

    .sort-select {
      width: 200px;
    }

    .reviews-list {
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    .review-card {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 14px;
      padding: 18px 20px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .review-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
    }

    .review-meta-left {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 10px;
    }

    .author-name {
      font-weight: 600;
      font-size: 0.9rem;
      color: #1e293b;
      overflow-wrap: anywhere;
    }

    .verified-pill {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 2px 9px;
      border-radius: 999px;
      background-color: #f0fdf4;
      border: 1px solid #bbf7d0;
      color: #15803d;
      font-size: 0.74rem;
      font-weight: 600;
    }

    .verified-pill mat-icon {
      font-size: 14px;
      width: 14px;
      height: 14px;
    }

    .review-date {
      font-size: 0.8rem;
      color: #64748b;
    }

    .review-title {
      margin: 0;
      font-size: 1rem;
      font-weight: 700;
      color: #0f172a;
      overflow-wrap: anywhere;
    }

    .review-comment {
      margin: 0;
      font-size: 0.92rem;
      line-height: 1.55;
      color: #334155;
      white-space: pre-line;
      overflow-wrap: anywhere;
    }

    .review-photos {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      margin-top: 4px;
    }

    .photo-thumb-btn {
      padding: 0;
      border: 1px solid #cbd5e1;
      border-radius: 10px;
      overflow: hidden;
      width: 84px;
      height: 84px;
      cursor: pointer;
      background: #f8fafc;
      transition: transform 0.15s ease, border-color 0.15s ease;
    }

    .photo-thumb-btn:hover {
      transform: translateY(-2px);
      border-color: #0284c7;
    }

    .photo-thumb-btn img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }

    .state-box,
    .empty-box {
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      gap: 10px;
      padding: 36px 24px;
      border-radius: 14px;
    }

    .state-box.compact {
      padding: 20px;
    }

    .state-icon,
    .empty-icon {
      font-size: 40px;
      width: 40px;
      height: 40px;
      color: #94a3b8;
    }

    .empty-box h3,
    .state-box h3 {
      margin: 0;
      font-size: 1.05rem;
      color: #1e293b;
    }

    .empty-box p,
    .state-box p {
      margin: 0;
      color: #64748b;
      font-size: 0.88rem;
      max-width: 460px;
    }

    .load-more-row {
      display: flex;
      justify-content: center;
      margin-top: 4px;
    }

    @media (max-width: 640px) {
      .sort-select {
        width: 100%;
      }

      .review-card {
        padding: 14px;
      }
    }

    @media (pointer: coarse) {
      .filter-pill {
        min-height: 40px;
        padding: 8px 14px;
      }
    }
  `]
})
export class AvaliacoesSectionComponent implements OnChanges {
  @Input({ required: true }) jogoId!: number;
  @Input() jogoNome = '';
  @Output() resumoAtualizado = new EventEmitter<AvaliacaoResumoDTO>();

  private readonly avaliacaoService = inject(AvaliacaoService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  readonly authService = inject(AuthService);

  readonly resumo = signal<AvaliacaoResumoDTO | null>(null);
  readonly elegibilidade = signal<AvaliacaoElegibilidadeDTO | null>(null);
  readonly avaliacoes = signal<AvaliacaoResponseDTO[]>([]);

  readonly filtroNota = signal<number | null>(null);
  readonly apenasComFotos = signal<boolean>(false);
  readonly ordenarPor = signal<AvaliacaoOrdenacao>('RECENTES');
  readonly paginaAtual = signal<number>(0);
  readonly totalPaginas = signal<number>(0);
  readonly totalElementos = signal<number>(0);

  readonly carregandoResumo = signal<boolean>(true);
  readonly carregandoLista = signal<boolean>(false);
  readonly carregandoMais = signal<boolean>(false);
  readonly erro = signal<string | null>(null);

  private readonly pageSize = 8;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['jogoId'] && this.jogoId) {
      this.recarregarTudo();
    }
  }

  recarregarTudo(): void {
    this.carregandoResumo.set(true);
    this.erro.set(null);
    this.paginaAtual.set(0);

    const deveChecarElegibilidade =
      this.authService.isAuthenticated() && !this.authService.isAdmin();

    forkJoin({
      resumo: this.avaliacaoService.obterResumo(this.jogoId),
      pagina: this.avaliacaoService.listarPorJogo(this.jogoId, {
        nota: this.filtroNota(),
        comFotos: this.apenasComFotos(),
        ordenarPor: this.ordenarPor(),
        page: 0,
        size: this.pageSize
      }),
      elegibilidade: deveChecarElegibilidade
        ? this.avaliacaoService.verificarElegibilidade(this.jogoId).pipe(catchError(() => of(null)))
        : of(null)
    })
      .pipe(finalize(() => this.carregandoResumo.set(false)))
      .subscribe({
        next: ({ resumo, pagina, elegibilidade }) => {
          this.resumo.set(resumo);
          this.resumoAtualizado.emit(resumo);
          this.avaliacoes.set(pagina.items);
          this.paginaAtual.set(pagina.page);
          this.totalPaginas.set(pagina.totalPages);
          this.totalElementos.set(pagina.totalElements);
          this.elegibilidade.set(elegibilidade);
        },
        error: () => {
          this.erro.set('Verifique sua conexão ou tente novamente em instantes.');
        }
      });
  }

  selecionarNota(nota: number | null): void {
    this.filtroNota.set(nota);
    this.carregarLista(0, false);
  }

  toggleComFotos(): void {
    this.apenasComFotos.update((v) => !v);
    this.carregarLista(0, false);
  }

  alterarOrdenacao(ord: AvaliacaoOrdenacao): void {
    this.ordenarPor.set(ord);
    this.carregarLista(0, false);
  }

  limparFiltros(): void {
    this.filtroNota.set(null);
    this.apenasComFotos.set(false);
    this.carregarLista(0, false);
  }

  carregarMais(): void {
    this.carregarLista(this.paginaAtual() + 1, true);
  }

  abrirModalAvaliacao(existente: AvaliacaoResponseDTO | null): void {
    const data: AvaliacaoFormDialogData = {
      jogoId: this.jogoId,
      jogoNome: this.jogoNome,
      avaliacaoExistente: existente
    };

    const ref = this.dialog.open(AvaliacaoFormDialogComponent, {
      data,
      width: '620px',
      maxWidth: '95vw'
    });

    ref.afterClosed().subscribe((resultado) => {
      if (resultado) {
        this.recarregarTudo();
      }
    });
  }

  confirmarExclusao(avaliacao: AvaliacaoResponseDTO): void {
    const data: ConfirmDialogData = {
      titulo: 'Excluir avaliação',
      mensagem: 'Deseja realmente excluir sua avaliação e as fotos enviadas? Você poderá avaliar novamente depois.',
      botaoConfirmar: 'Excluir avaliação',
      botaoCancelar: 'Manter'
    };

    const ref = this.dialog.open(ConfirmDialogComponent, {
      data,
      width: '420px',
      maxWidth: '95vw'
    });

    ref.afterClosed().subscribe((confirmed) => {
      if (!confirmed) {
        return;
      }
      this.avaliacaoService.excluir(avaliacao.id).subscribe({
        next: () => {
          this.snackBar.open('Avaliação excluída com sucesso.', 'OK', { duration: 3000 });
          this.recarregarTudo();
        }
      });
    });
  }

  abrirGaleria(avaliacao: AvaliacaoResponseDTO, indexInicial: number): void {
    if (!avaliacao.imagens.length) {
      return;
    }
    const ordenada = [
      avaliacao.imagens[indexInicial],
      ...avaliacao.imagens.filter((_, idx) => idx !== indexInicial)
    ];

    const [principal, ...demais] = ordenada;
    const data: ImagePreviewDialogData = {
      titulo: avaliacao.titulo || `Avaliação de ${avaliacao.autorNome}`,
      subtitulo: `${avaliacao.nota}/5 estrelas • Compra verificada`,
      descricao: avaliacao.comentario ?? undefined,
      imagemUrl: principal.url,
      galeria: demais.map((img, idx) => ({
        label: `Foto ${idx + 2}`,
        imagemUrl: img.url
      }))
    };

    this.dialog.open(ImagePreviewDialogComponent, {
      data,
      width: '720px',
      maxWidth: '95vw'
    });
  }

  resolverUrl(url: string): string {
    return resolveImageUrl(url) ?? '';
  }

  private carregarLista(page: number, append: boolean): void {
    if (append) {
      this.carregandoMais.set(true);
    } else {
      this.carregandoLista.set(true);
    }

    this.avaliacaoService
      .listarPorJogo(this.jogoId, {
        nota: this.filtroNota(),
        comFotos: this.apenasComFotos(),
        ordenarPor: this.ordenarPor(),
        page,
        size: this.pageSize
      })
      .pipe(
        finalize(() => {
          this.carregandoLista.set(false);
          this.carregandoMais.set(false);
        })
      )
      .subscribe({
        next: (pagina) => {
          this.avaliacoes.set(append ? [...this.avaliacoes(), ...pagina.items] : pagina.items);
          this.paginaAtual.set(pagina.page);
          this.totalPaginas.set(pagina.totalPages);
          this.totalElementos.set(pagina.totalElements);
        }
      });
  }
}
