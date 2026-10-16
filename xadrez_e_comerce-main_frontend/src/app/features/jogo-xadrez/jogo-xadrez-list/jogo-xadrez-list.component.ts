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
    MatDialogModule
  ],
  templateUrl: './jogo-xadrez-list.component.html',
  styleUrls: ['./jogo-xadrez-list.component.css']
})
export class JogoXadrezListComponent implements OnInit {
  private readonly jogoService = inject(JogoXadrezService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly router = inject(Router);
  private readonly dialog = inject(MatDialog);

  displayedColumns: string[] = ['id', 'nome', 'preco', 'custoProducao', 'estoqueDisponivel', 'descricao', 'acoes'];
  dataSource = new MatTableDataSource<JogoXadrez>([]);
  isLoading = false;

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
