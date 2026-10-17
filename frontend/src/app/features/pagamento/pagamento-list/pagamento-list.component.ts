import { Component, OnInit, ViewChild, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatPaginator, MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatChipsModule } from '@angular/material/chips';
import { MatTooltipModule } from '@angular/material/tooltip';

import { PagamentoResponseDTO } from '../../../core/models/pagamento.model';
import { PagamentoService } from '../../../core/services/pagamento.service';

@Component({
  selector: 'app-pagamento-list',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    MatTableModule,
    MatPaginatorModule,
    MatButtonModule,
    MatIconModule,
    MatCardModule,
    MatProgressBarModule,
    MatChipsModule,
    MatTooltipModule
  ],
  templateUrl: './pagamento-list.component.html',
  styleUrls: ['./pagamento-list.component.css']
})
export class PagamentoListComponent implements OnInit {
  private readonly pagamentoService = inject(PagamentoService);

  displayedColumns: string[] = [
    'id',
    'pedidoId',
    'tipo',
    'status',
    'identificadorTransacao',
    'valor',
    'dataConfirmacao',
    'dataCadastro'
  ];

  dataSource = new MatTableDataSource<PagamentoResponseDTO>([]);
  isLoading = false;

  pageIndex = 0;
  pageSize = 10;
  totalElements = 0;

  @ViewChild(MatPaginator) paginator!: MatPaginator;

  ngOnInit(): void {
    this.carregarPagamentos();
  }

  carregarPagamentos(): void {
    this.isLoading = true;
    this.pagamentoService.findAll(this.pageIndex, this.pageSize).subscribe({
      next: (result) => {
        this.dataSource.data = result.items;
        this.totalElements = result.totalCount;
        this.pageIndex = result.page;
        this.pageSize = result.pageSize;
        this.isLoading = false;
      },
      error: () => {
        this.isLoading = false;
      }
    });
  }

  onPageChange(event: PageEvent): void {
    this.pageIndex = event.pageIndex;
    this.pageSize = event.pageSize;
    this.carregarPagamentos();
  }
}

