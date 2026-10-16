import { Component, OnInit, ViewChild, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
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
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';

import { FabricanteResponseDTO } from '../../../core/models/fabricante.model';
import { FabricanteService } from '../../../core/services/fabricante.service';
import { ConfirmDialogComponent, ConfirmDialogData } from '../../../shared/components/confirm-dialog/confirm-dialog.component';

@Component({
  selector: 'app-fabricante-list',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    FormsModule,
    MatTableModule,
    MatPaginatorModule,
    MatSortModule,
    MatButtonModule,
    MatIconModule,
    MatCardModule,
    MatProgressBarModule,
    MatDialogModule,
    MatTooltipModule,
    MatFormFieldModule,
    MatInputModule
  ],
  templateUrl: './fabricante-list.component.html',
  styleUrls: ['./fabricante-list.component.css']
})
export class FabricanteListComponent implements OnInit {
  private readonly fabricanteService = inject(FabricanteService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  displayedColumns: string[] = ['id', 'nome', 'cnpj', 'telefone', 'acoes'];
  dataSource = new MatTableDataSource<FabricanteResponseDTO>([]);
  isLoading = false;
  filtroNome = '';

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  ngOnInit(): void {
    this.carregarFabricantes();
  }

  carregarFabricantes(): void {
    this.isLoading = true;
    if (this.filtroNome.trim()) {
      this.fabricanteService.findByNome(this.filtroNome.trim()).subscribe({
        next: (dados) => {
          this.dataSource.data = dados;
          this.dataSource.paginator = this.paginator;
          this.dataSource.sort = this.sort;
          this.isLoading = false;
        },
        error: () => {
          this.isLoading = false;
        }
      });
    } else {
      this.fabricanteService.findAll().subscribe({
        next: (dados) => {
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
  }

  limparFiltro(): void {
    this.filtroNome = '';
    this.carregarFabricantes();
  }

  excluirFabricante(fabricante: FabricanteResponseDTO): void {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      data: {
        titulo: 'Excluir Fabricante',
        mensagem: `Deseja realmente excluir o fabricante "${fabricante.nome}"?`
      } as ConfirmDialogData
    });

    dialogRef.afterClosed().subscribe((confirmado) => {
      if (confirmado) {
        this.isLoading = true;
        this.fabricanteService.delete(fabricante.id).subscribe({
          next: () => {
            this.snackBar.open('Fabricante excluído com sucesso!', 'OK', { duration: 3500 });
            this.carregarFabricantes();
          },
          error: () => {
            this.isLoading = false;
          }
        });
      }
    });
  }
}

