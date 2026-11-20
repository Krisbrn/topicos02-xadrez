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
import { MatChipsModule } from '@angular/material/chips';

import { RelogioResponseDTO } from '../../../core/models/relogio.model';
import { RelogioService } from '../../../core/services/relogio.service';
import { ConfirmDialogComponent, ConfirmDialogData } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { ImageThumbnailComponent } from '../../../shared/components/image-thumbnail/image-thumbnail.component';
import {
  ImagePreviewDialogComponent,
  ImagePreviewDialogData
} from '../../../shared/components/image-preview-dialog/image-preview-dialog.component';

@Component({
  selector: 'app-relogio-list',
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
    MatChipsModule,
    ImageThumbnailComponent
  ],
  templateUrl: './relogio-list.component.html',
  styleUrls: ['./relogio-list.component.css']
})
export class RelogioListComponent implements OnInit {
  private readonly relogioService = inject(RelogioService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  displayedColumns: string[] = [
    'id',
    'imagem',
    'modelo',
    'tipo',
    'dimensoes',
    'fabricante',
    'custoProducao',
    'detalhes',
    'dataCadastro',
    'acoes'
  ];

  dataSource = new MatTableDataSource<RelogioResponseDTO>([]);
  isLoading = false;
  imageCacheBuster = Date.now();

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  ngOnInit(): void {
    this.carregarRelogios();
  }

  carregarRelogios(): void {
    this.isLoading = true;
    this.relogioService.findAll().subscribe({
      next: (dados) => {
        this.imageCacheBuster = Date.now();
        this.dataSource.data = dados;
        this.dataSource.paginator = this.paginator;
        this.dataSource.sort = this.sort;
        this.isLoading = false;
      },
      error: () => {
        this.isLoading = false;
      }
    });
  }

  visualizarImagem(relogio: RelogioResponseDTO): void {
    const dialogData: ImagePreviewDialogData = {
      titulo: relogio.modelo,
      subtitulo: `Relógio #${relogio.id} • ${relogio.relogioDigital ? 'Digital' : 'Analógico'}`,
      badges: [
        relogio.dimensoes ? `Dimensões: ${relogio.dimensoes}` : '',
        relogio.fabricante?.nome ? `Fabricante: ${relogio.fabricante.nome}` : ''
      ].filter(Boolean),
      imagemUrl: relogio.imagemUrl
    };

    this.dialog.open(ImagePreviewDialogComponent, {
      width: '560px',
      maxWidth: '95vw',
      data: dialogData
    });
  }

  excluirRelogio(relogio: RelogioResponseDTO): void {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      data: {
        titulo: 'Excluir Relógio',
        mensagem: `Deseja realmente excluir o relógio "${relogio.modelo}"?`
      } as ConfirmDialogData
    });

    dialogRef.afterClosed().subscribe((confirmado) => {
      if (confirmado) {
        this.isLoading = true;
        this.relogioService.delete(relogio.id).subscribe({
          next: () => {
            this.snackBar.open('Relógio excluído com sucesso!', 'OK', { duration: 3500 });
            this.carregarRelogios();
          },
          error: () => {
            this.isLoading = false;
          }
        });
      }
    });
  }
}

