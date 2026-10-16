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
    MatTooltipModule
  ],
  templateUrl: './tabuleiro-list.component.html',
  styleUrls: ['./tabuleiro-list.component.css']
})
export class TabuleiroListComponent implements OnInit {
  private readonly tabuleiroService = inject(TabuleiroService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  displayedColumns: string[] = ['id', 'tamanho', 'material', 'fabricante', 'custoProducao', 'dataCadastro', 'acoes'];
  dataSource = new MatTableDataSource<TabuleiroResponseDTO>([]);
  isLoading = false;

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  ngOnInit(): void {
    this.carregarTabuleiros();
  }

  carregarTabuleiros(): void {
    this.isLoading = true;
    this.tabuleiroService.findAll().subscribe({
      next: (tabuleiros) => {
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

  excluirTabuleiro(tabuleiro: TabuleiroResponseDTO): void {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      data: {
        titulo: 'Excluir Tabuleiro',
        mensagem: `Deseja realmente excluir o tabuleiro de tamanho "${tabuleiro.tamanho}"?`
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

