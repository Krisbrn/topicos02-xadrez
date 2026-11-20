import { Component, OnInit, ViewChild, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';

import { JogoXadrez } from '../../../core/models/jogo-xadrez.model';
import { JogoXadrezService } from '../../../core/services/jogo-xadrez.service';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { ImageThumbnailComponent } from '../../../shared/components/image-thumbnail/image-thumbnail.component';
import {
  ImageGalleryItem,
  ImagePreviewDialogComponent,
  ImagePreviewDialogData
} from '../../../shared/components/image-preview-dialog/image-preview-dialog.component';
import { createNormalizedFilterPredicate } from '../../../shared/utils/table-filter.utils';

@Component({
  selector: 'app-jogo-xadrez-list',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    MatTableModule,
    MatPaginatorModule,
    MatSortModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatCardModule,
    MatSnackBarModule,
    MatProgressBarModule,
    MatTooltipModule,
    MatDialogModule,
    ImageThumbnailComponent
  ],
  templateUrl: './jogo-xadrez-list.component.html',
  styleUrls: ['./jogo-xadrez-list.component.css']
})
export class JogoXadrezListComponent implements OnInit {
  private readonly jogoService = inject(JogoXadrezService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly router = inject(Router);
  private readonly dialog = inject(MatDialog);

  displayedColumns: string[] = ['id', 'imagem', 'nome', 'preco', 'custoProducao', 'estoqueDisponivel', 'descricao', 'acoes'];
  dataSource = new MatTableDataSource<JogoXadrez>([]);
  isLoading = false;
  imageCacheBuster = Date.now();

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  ngOnInit(): void {
    this.configurarFiltro();
    this.carregarJogos();
  }

  private configurarFiltro(): void {
    this.dataSource.filterPredicate = createNormalizedFilterPredicate<JogoXadrez>([
      'nome',
      'descricao',
      'id',
      'preco',
      'custoProducao',
      'estoqueDisponivel'
    ]);
  }

  carregarJogos(): void {
    this.isLoading = true;
    this.jogoService.findAll().subscribe({
      next: (jogos) => {
        this.imageCacheBuster = Date.now();
        this.dataSource.data = jogos;
        this.dataSource.paginator = this.paginator;
        this.dataSource.sort = this.sort;
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Erro ao carregar jogos de xadrez', err);
        this.snackBar.open('Erro ao carregar lista de jogos de xadrez.', 'Fechar', {
          duration: 4000,
          horizontalPosition: 'end',
          verticalPosition: 'top'
        });
        this.isLoading = false;
      }
    });
  }

  aplicarFiltro(event: Event): void {
    const filterValue = (event.target as HTMLInputElement).value;
    this.dataSource.filter = filterValue.trim();

    if (this.dataSource.paginator) {
      this.dataSource.paginator.firstPage();
    }
  }

  limparFiltro(input: HTMLInputElement): void {
    input.value = '';
    this.dataSource.filter = '';

    if (this.dataSource.paginator) {
      this.dataSource.paginator.firstPage();
    }
  }

  visualizarJogo(jogo: JogoXadrez, event?: Event): void {
    if (event) {
      event.stopPropagation();
    }

    const galeria: ImageGalleryItem[] = [];
    if (jogo.tabuleiro?.imagemUrl) {
      galeria.push({
        label: `Tabuleiro (${jogo.tabuleiro.tamanho})`,
        imagemUrl: jogo.tabuleiro.imagemUrl
      });
    }
    if (jogo.kitPeca?.imagemUrl) {
      galeria.push({
        label: `Kit de Peças #${jogo.kitPeca.id}`,
        imagemUrl: jogo.kitPeca.imagemUrl
      });
    }
    if (jogo.relogio?.imagemUrl) {
      galeria.push({
        label: `Relógio (${jogo.relogio.modelo})`,
        imagemUrl: jogo.relogio.imagemUrl
      });
    }

    const precoFormatado = new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(jogo.preco);

    const dialogData: ImagePreviewDialogData = {
      titulo: jogo.nome,
      subtitulo: `Jogo de Xadrez #${jogo.id}`,
      descricao: jogo.descricao,
      badges: [precoFormatado, `Estoque: ${jogo.estoqueDisponivel} un.`],
      imagemUrl: jogo.imagemUrl,
      galeria
    };

    this.dialog.open(ImagePreviewDialogComponent, {
      width: '640px',
      maxWidth: '95vw',
      data: dialogData
    });
  }

  editarJogo(jogo: JogoXadrez, event?: Event): void {
    if (event) {
      event.stopPropagation();
    }
    this.router.navigate(['/admin/jogo-xadrez/editar', jogo.id]);
  }

  excluirJogo(jogo: JogoXadrez, event?: Event): void {
    if (event) {
      event.stopPropagation();
    }
    if (!jogo.id) return;

    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: '420px',
      data: {
        titulo: 'Excluir Jogo de Xadrez',
        mensagem: `Deseja realmente excluir o jogo "${jogo.nome}" (#${jogo.id})? Esta ação não poderá ser desfeita.`,
        botaoConfirmar: 'Excluir Jogo',
        botaoCancelar: 'Cancelar'
      }
    });

    dialogRef.afterClosed().subscribe((confirmado) => {
      if (confirmado) {
        this.jogoService.delete(jogo.id!).subscribe({
          next: () => {
            this.snackBar.open(`Jogo "${jogo.nome}" excluído com sucesso!`, 'Fechar', {
              duration: 3000,
              horizontalPosition: 'end',
              verticalPosition: 'top'
            });
            this.carregarJogos();
          },
          error: (err) => {
            console.error('Erro ao excluir jogo', err);
            const mensagem =
              err.error?.detail ||
              err.error?.message ||
              (typeof err.error === 'string' ? err.error : null) ||
              'Erro ao tentar excluir o jogo de xadrez.';

            this.snackBar.open(mensagem, 'Fechar', {
              duration: 5000,
              horizontalPosition: 'end',
              verticalPosition: 'top'
            });
          }
        });
      }
    });
  }
}
