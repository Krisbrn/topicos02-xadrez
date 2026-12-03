import { Component, OnInit, ViewChild, inject, signal } from '@angular/core';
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
import { finalize } from 'rxjs';

import { PedidoResponseDTO } from '../../../core/models/pedido.model';
import { PedidoService } from '../../../core/services/pedido.service';

@Component({
  selector: 'app-pedido-list',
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
  templateUrl: './pedido-list.component.html',
  styleUrls: ['./pedido-list.component.css']
})
export class PedidoListComponent implements OnInit {
  private readonly pedidoService = inject(PedidoService);

  displayedColumns: string[] = [
    'id',
    'usuarioEmail',
    'dataCadastro',
    'status',
    'subtotal',
    'desconto',
    'frete',
    'valorTotal',
    'acoes'
  ];

  dataSource = new MatTableDataSource<PedidoResponseDTO>([]);
  readonly isLoading = signal<boolean>(false);

  readonly pageIndex = signal<number>(0);
  readonly pageSize = signal<number>(10);
  readonly totalElements = signal<number>(0);

  @ViewChild(MatPaginator) paginator!: MatPaginator;

  ngOnInit(): void {
    this.carregarPedidos();
  }

  carregarPedidos(): void {
    this.isLoading.set(true);
    const page = this.pageIndex();
    const size = this.pageSize();
    this.pedidoService
      .findAll(page, size)
      .pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: (pedidos) => {
          this.dataSource.data = pedidos;
          this.totalElements.set(page * size + pedidos.length + (pedidos.length === size ? 1 : 0));
        }
      });
  }

  onPageChange(event: PageEvent): void {
    this.pageIndex.set(event.pageIndex);
    this.pageSize.set(event.pageSize);
    this.carregarPedidos();
  }
}

