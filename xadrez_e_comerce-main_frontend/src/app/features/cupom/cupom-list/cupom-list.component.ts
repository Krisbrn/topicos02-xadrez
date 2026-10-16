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
import { MatSlideToggleModule } from '@angular/material/slide-toggle';

import { CupomDescontoResponseDTO } from '../../../core/models/cupom.model';
import { CupomService } from '../../../core/services/cupom.service';
import { ConfirmDialogComponent, ConfirmDialogData } from '../../../shared/components/confirm-dialog/confirm-dialog.component';

@Component({
  selector: 'app-cupom-list',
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
    MatSlideToggleModule
  ],
  templateUrl: './cupom-list.component.html',
  styleUrls: ['./cupom-list.component.css']
})
export class CupomListComponent implements OnInit {
  private readonly cupomService = inject(CupomService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  displayedColumns: string[] = [
    'id',
    'codigo',
    'tipo',
    'valor',
    'dataValidade',
    'usoMaximo',
    'usosRealizados',
    'ativo',
    'acoes'
  ];

  dataSource = new MatTableDataSource<CupomDescontoResponseDTO>([]);
  isLoading = false;

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  ngOnInit(): void {
    this.carregarCupons();
  }

  carregarCupons(): void {
    this.isLoading = true;
    this.cupomService.findAll().subscribe({
      next: (cupons) => {
        this.dataSource.data = cupons;
        this.dataSource.paginator = this.paginator;
        this.dataSource.sort = this.sort;
        this.isLoading = false;
      },
      error: () => {
        this.isLoading = false;
      }
    });
  }

  excluirCupom(cupom: CupomDescontoResponseDTO): void {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      data: {
        titulo: 'Excluir Cupom',
        mensagem: `Deseja realmente excluir o cupom "${cupom.codigo}"?`
      } as ConfirmDialogData
    });

    dialogRef.afterClosed().subscribe((confirmado) => {
      if (confirmado) {
        this.isLoading = true;
        this.cupomService.delete(cupom.id).subscribe({
          next: () => {
            this.snackBar.open('Cupom excluído com sucesso!', 'OK', { duration: 3500 });
            this.carregarCupons();
          },
          error: () => {
            this.isLoading = false;
          }
        });
      }
    });
  }
}

