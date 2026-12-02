import { Component, OnInit, ViewChild, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';

import { TemaResponseDTO } from '../../../core/models/tema.model';
import { TemaService } from '../../../core/services/tema.service';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { ImageThumbnailComponent } from '../../../shared/components/image-thumbnail/image-thumbnail.component';
import { createNormalizedFilterPredicate } from '../../../shared/utils/table-filter.utils';

@Component({
  selector: 'app-tema-list',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    MatTableModule,
    MatPaginatorModule,
    MatSortModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatSlideToggleModule,
    MatTooltipModule,
    MatProgressBarModule,
    ImageThumbnailComponent
  ],
  templateUrl: './tema-list.component.html',
  styleUrls: ['./tema-list.component.css']
})
export class TemaListComponent implements OnInit {
  private readonly temaService = inject(TemaService);
  private readonly router = inject(Router);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  displayedColumns: string[] = [
    'id',
    'imagem',
    'nome',
    'slug',
    'corDestaque',
    'ordemExibicao',
    'status',
    'acoes'
  ];
  dataSource = new MatTableDataSource<TemaResponseDTO>([]);
  isLoading = false;
  incluirExcluidos = false;

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  ngOnInit(): void {
    this.dataSource.filterPredicate = createNormalizedFilterPredicate<TemaResponseDTO>();
    this.carregarTemas();
  }

  carregarTemas(): void {
    this.isLoading = true;
    this.temaService.findAll(this.incluirExcluidos).subscribe({
      next: (dados) => {
        this.dataSource.data = dados;
        if (this.paginator) {
          this.dataSource.paginator = this.paginator;
        }
        if (this.sort) {
          this.dataSource.sort = this.sort;
        }
        this.isLoading = false;
      },
      error: () => {
        this.isLoading = false;
      }
    });
  }

  alternarExcluidos(checked: boolean): void {
    this.incluirExcluidos = checked;
    this.carregarTemas();
  }

  aplicarFiltro(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.dataSource.filter = value.trim().toLowerCase();
    if (this.dataSource.paginator) {
      this.dataSource.paginator.firstPage();
    }
  }

  editar(tema: TemaResponseDTO): void {
    this.router.navigate(['/admin/tema/editar', tema.id]);
  }

  excluir(tema: TemaResponseDTO): void {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: '420px',
      data: {
        titulo: 'Ocultar Tema (Soft Delete)',
        mensagem: `Deseja remover o tema "${tema.nome}" do frontend? O registro será mantido no banco (acessivelFrontend = false) e poderá ser restaurado depois.`,
        botaoConfirmar: 'Confirmar Exclusão',
        botaoCancelar: 'Cancelar'
      }
    });

    dialogRef.afterClosed().subscribe((confirmed) => {
      if (confirmed) {
        this.temaService.delete(tema.id).subscribe({
          next: () => {
            this.snackBar.open('Tema ocultado do frontend (soft delete)!', 'OK', { duration: 3500 });
            this.carregarTemas();
          }
        });
      }
    });
  }

  restaurar(tema: TemaResponseDTO): void {
    this.temaService.restaurar(tema.id).subscribe({
      next: () => {
        this.snackBar.open(`Tema "${tema.nome}" restaurado e acessível no frontend!`, 'OK', {
          duration: 3500
        });
        this.carregarTemas();
      }
    });
  }
}
