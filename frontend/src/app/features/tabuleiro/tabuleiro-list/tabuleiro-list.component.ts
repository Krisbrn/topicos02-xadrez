import { Component, OnInit, ViewChild, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';

import { TabuleiroResponseDTO } from '../../../core/models/tabuleiro.model';
import { TabuleiroService } from '../../../core/services/tabuleiro.service';
import { ConfirmDialogComponent, ConfirmDialogData } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { ImageThumbnailComponent } from '../../../shared/components/image-thumbnail/image-thumbnail.component';
import {
  ImagePreviewDialogComponent,
  ImagePreviewDialogData
} from '../../../shared/components/image-preview-dialog/image-preview-dialog.component';
import { formatTabuleiroLabel } from '../../../shared/utils/tabuleiro.utils';

@Component({
  selector: 'app-tabuleiro-list',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    MatTableModule,
    MatPaginatorModule,
    MatSortModule,
    MatButtonModule,
    MatIconModule,
    MatCardModule,
    MatProgressBarModule,
    MatDialogModule,
    MatTooltipModule,
    ImageThumbnailComponent
  ],
  templateUrl: './tabuleiro-list.component.html',
  styleUrls: ['./tabuleiro-list.component.css']
})
export class TabuleiroListComponent implements OnInit {
  private readonly tabuleiroService = inject(TabuleiroService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  displayedColumns: string[] = ['id', 'imagem', 'tamanho', 'material', 'fabricante', 'custoProducao', 'dataCadastro', 'acoes'];
  dataSource = new MatTableDataSource<TabuleiroResponseDTO>([]);
  isLoading = false;
  imageCacheBuster = Date.now();
  readonly formatTabuleiroLabel = formatTabuleiroLabel;

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  ngOnInit(): void {
    this.carregarTabuleiros();
  }

  carregarTabuleiros(): void {
    this.isLoading = true;
    this.tabuleiroService.findAll().subscribe({
      next: (tabuleiros) => {
        this.imageCacheBuster = Date.now();
        this.dataSource.data = tabuleiros;
        this.dataSource.paginator = this.paginator;
        this.dataSource.sort = this.sort;
        this.isLoading = false;
      },
      error: () => {
        this.isLoading = false;
      }
    });
  }

  visualizarImagem(tabuleiro: TabuleiroResponseDTO): void {
    const nome = tabuleiro.nomeTematico?.trim();
    const specs = [tabuleiro.tamanho?.trim(), tabuleiro.material?.nome?.trim()].filter(Boolean).join(', ');
    const dialogData: ImagePreviewDialogData = {
      titulo: nome || formatTabuleiroLabel(tabuleiro),
      subtitulo: nome
        ? specs || tabuleiro.fabricante?.nome || undefined
        : tabuleiro.fabricante?.nome || undefined,
      badges: [
        tabuleiro.material?.nome ? `Material: ${tabuleiro.material.nome}` : '',
        tabuleiro.fabricante?.nome ? `Fabricante: ${tabuleiro.fabricante.nome}` : ''
      ].filter(Boolean),
      imagemUrl: tabuleiro.imagemUrl
    };

    this.dialog.open(ImagePreviewDialogComponent, {
      width: '560px',
      maxWidth: '95vw',
      data: dialogData
    });
  }

  excluirTabuleiro(tabuleiro: TabuleiroResponseDTO): void {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      data: {
        titulo: 'Excluir Tabuleiro',
        mensagem: `Deseja realmente excluir o tabuleiro "${formatTabuleiroLabel(tabuleiro)}"?`
      } as ConfirmDialogData
    });

    dialogRef.afterClosed().subscribe((confirmado) => {
      if (confirmado) {
        this.isLoading = true;
        this.tabuleiroService.delete(tabuleiro.id).subscribe({
          next: () => {
            this.snackBar.open('Tabuleiro excluído com sucesso!', 'OK', { duration: 3500 });
            this.carregarTabuleiros();
          },
          error: () => {
            this.isLoading = false;
          }
        });
      }
    });
  }
}

