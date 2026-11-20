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

import { PecaResponseDTO } from '../../../core/models/peca.model';
import { PecaService } from '../../../core/services/peca.service';
import { ConfirmDialogComponent, ConfirmDialogData } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { ImageThumbnailComponent } from '../../../shared/components/image-thumbnail/image-thumbnail.component';
import {
  ImagePreviewDialogComponent,
  ImagePreviewDialogData
} from '../../../shared/components/image-preview-dialog/image-preview-dialog.component';

@Component({
  selector: 'app-peca-list',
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
  templateUrl: './peca-list.component.html',
  styleUrls: ['./peca-list.component.css']
})
export class PecaListComponent implements OnInit {
  private readonly pecaService = inject(PecaService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  displayedColumns: string[] = ['id', 'imagem', 'tipo', 'cor', 'material', 'dimensoes', 'dataCadastro', 'acoes'];
  dataSource = new MatTableDataSource<PecaResponseDTO>([]);
  isLoading = false;
  imageCacheBuster = Date.now();

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  ngOnInit(): void {
    this.carregarPecas();
  }

  carregarPecas(): void {
    this.isLoading = true;
    this.pecaService.findAll().subscribe({
      next: (pecas) => {
        this.imageCacheBuster = Date.now();
        this.dataSource.data = pecas;
        this.dataSource.paginator = this.paginator;
        this.dataSource.sort = this.sort;
        this.isLoading = false;
      },
      error: () => {
        this.isLoading = false;
      }
    });
  }

  visualizarImagem(peca: PecaResponseDTO): void {
    const dialogData: ImagePreviewDialogData = {
      titulo: `${peca.tipo} (${peca.cor})`,
      subtitulo: `Peça #${peca.id}`,
      badges: [
        peca.material?.nome ? `Material: ${peca.material.nome}` : '',
        `${peca.alturaCm} cm × ${peca.diametroCm} cm ⌀`
      ].filter(Boolean),
      imagemUrl: peca.imagemUrl
    };

    this.dialog.open(ImagePreviewDialogComponent, {
      width: '560px',
      maxWidth: '95vw',
      data: dialogData
    });
  }

  excluirPeca(peca: PecaResponseDTO): void {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      data: {
        titulo: 'Excluir Peça',
        mensagem: `Deseja realmente excluir a peça "${peca.tipo} (${peca.cor})"?`
      } as ConfirmDialogData
    });

    dialogRef.afterClosed().subscribe((confirmado) => {
      if (confirmado) {
        this.isLoading = true;
        this.pecaService.delete(peca.id).subscribe({
          next: () => {
            this.snackBar.open('Peça excluída com sucesso!', 'OK', { duration: 3500 });
            this.carregarPecas();
          },
          error: () => {
            this.isLoading = false;
          }
        });
      }
    });
  }
}

