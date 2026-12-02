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
import { MatChipsModule } from '@angular/material/chips';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';

import { KitPecaResponseDTO } from '../../../core/models/kit-peca.model';
import { KitPecaService } from '../../../core/services/kit-peca.service';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { ImageThumbnailComponent } from '../../../shared/components/image-thumbnail/image-thumbnail.component';
import {
  ImagePreviewDialogComponent,
  ImagePreviewDialogData
} from '../../../shared/components/image-preview-dialog/image-preview-dialog.component';
import { createNormalizedFilterPredicate } from '../../../shared/utils/table-filter.utils';
import { formatKitPecaLabel } from '../../../shared/utils/kit-peca.utils';

@Component({
  selector: 'app-kit-peca-list',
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
    MatChipsModule,
    MatDialogModule,
    ImageThumbnailComponent
  ],
  templateUrl: './kit-peca-list.component.html',
  styleUrls: ['./kit-peca-list.component.css']
})
export class KitPecaListComponent implements OnInit {
  private readonly kitService = inject(KitPecaService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly router = inject(Router);
  private readonly dialog = inject(MatDialog);

  displayedColumns: string[] = ['id', 'imagem', 'fabricante', 'custoProducao', 'itens', 'dataCadastro', 'acoes'];
  dataSource = new MatTableDataSource<KitPecaResponseDTO>([]);
  isLoading = false;
  imageCacheBuster = Date.now();

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  ngOnInit(): void {
    this.configurarFiltro();
    this.carregarKits();
  }

  private configurarFiltro(): void {
    this.dataSource.filterPredicate = createNormalizedFilterPredicate<KitPecaResponseDTO>();
  }

  carregarKits(): void {
    this.isLoading = true;
    this.kitService.findAll().subscribe({
      next: (kits) => {
        this.imageCacheBuster = Date.now();
        this.dataSource.data = kits;
        this.dataSource.paginator = this.paginator;
        this.dataSource.sort = this.sort;
        this.isLoading = false;
      },
      error: (err: any) => {
        console.error('Erro ao carregar kits de peças', err);
        this.snackBar.open('Erro ao carregar lista de kits de peças.', 'Fechar', {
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

  readonly formatKitLabel = formatKitPecaLabel;

  totalPecas(kit: KitPecaResponseDTO): number {
    return kit.itens?.reduce((acc: number, item: any) => acc + (item.quantidade || 0), 0) || 0;
  }

  visualizarImagem(kit: KitPecaResponseDTO, event?: Event): void {
    if (event) {
      event.stopPropagation();
    }
    const nome = kit.nome?.trim();
    const dialogData: ImagePreviewDialogData = {
      titulo: nome || formatKitPecaLabel(kit),
      subtitulo: nome ? (kit.fabricante?.nome || 'Sem fabricante') : undefined,
      badges: [`${kit.itens?.length || 0} tipo(s)`, `${this.totalPecas(kit)} peças`],
      imagemUrl: kit.imagemUrl
    };

    this.dialog.open(ImagePreviewDialogComponent, {
      width: '560px',
      maxWidth: '95vw',
      data: dialogData
    });
  }

  editarKit(kit: KitPecaResponseDTO, event?: Event): void {
    if (event) {
      event.stopPropagation();
    }
    this.router.navigate(['/admin/kit-peca/editar', kit.id]);
  }

  excluirKit(kit: KitPecaResponseDTO, event?: Event): void {
    if (event) {
      event.stopPropagation();
    }
    if (!kit.id) return;

    const kitLabel = formatKitPecaLabel(kit);

    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: '420px',
      data: {
        titulo: 'Excluir Kit de Peças',
        mensagem: `Deseja realmente excluir o kit de peças "${kitLabel}"? Esta ação não poderá ser desfeita.`,
        botaoConfirmar: 'Excluir Kit',
        botaoCancelar: 'Cancelar'
      }
    });

    dialogRef.afterClosed().subscribe((confirmado) => {
      if (confirmado) {
        this.kitService.delete(kit.id!).subscribe({
          next: () => {
            this.snackBar.open(`Kit de peças "${kitLabel}" excluído com sucesso!`, 'Fechar', {
              duration: 3000,
              horizontalPosition: 'end',
              verticalPosition: 'top'
            });
            this.carregarKits();
          },
          error: (err) => {
            console.error('Erro ao excluir kit de peças', err);
            const mensagem =
              err.error?.detail ||
              err.error?.message ||
              (typeof err.error === 'string' ? err.error : null) ||
              'Não foi possível excluir o kit de peças. Verifique se ele não está vinculado a algum jogo de xadrez.';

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
