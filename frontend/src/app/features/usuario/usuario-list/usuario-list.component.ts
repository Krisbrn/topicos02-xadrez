import { Component, OnInit, ViewChild, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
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

import { UsuarioResponseDTO } from '../../../core/models/usuario.model';
import { UsuarioService } from '../../../core/services/usuario.service';
import { ConfirmDialogComponent, ConfirmDialogData } from '../../../shared/components/confirm-dialog/confirm-dialog.component';

@Component({
  selector: 'app-usuario-list',
  standalone: true,
  imports: [
    CommonModule,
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
  templateUrl: './usuario-list.component.html',
  styleUrls: ['./usuario-list.component.css']
})
export class UsuarioListComponent implements OnInit {
  private readonly usuarioService = inject(UsuarioService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  displayedColumns: string[] = ['id', 'nome', 'email', 'keycloakId', 'dataCadastro', 'acoes'];
  dataSource = new MatTableDataSource<UsuarioResponseDTO>([]);
  isLoading = false;

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  ngOnInit(): void {
    this.carregarUsuarios();
  }

  carregarUsuarios(): void {
    this.isLoading = true;
    this.usuarioService.findAll().subscribe({
      next: (usuarios) => {
        this.dataSource.data = usuarios;
        this.dataSource.paginator = this.paginator;
        this.dataSource.sort = this.sort;
        this.isLoading = false;
      },
      error: () => {
        this.isLoading = false;
      }
    });
  }

  aplicarFiltro(event: Event): void {
    const filterValue = (event.target as HTMLInputElement).value;
    this.dataSource.filter = filterValue.trim().toLowerCase();
  }

  promoverAdmin(usuario: UsuarioResponseDTO): void {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      data: {
        titulo: 'Promover para Administrador',
        mensagem: `Deseja conceder privilégios de administrador para ${usuario.nome || usuario.email}?`,
        botaoConfirmar: 'Promover',
        cor: 'primary',
        icone: 'admin_panel_settings',
        iconeTitulo: 'admin_panel_settings'
      } as ConfirmDialogData
    });

    dialogRef.afterClosed().subscribe((confirmado) => {
      if (confirmado) {
        this.isLoading = true;
        this.usuarioService.promote(usuario.id).subscribe({
          next: () => {
            this.snackBar.open(`Usuário ${usuario.nome} promovido a Administrador!`, 'OK', { duration: 4000 });
            this.carregarUsuarios();
          },
          error: () => {
            this.isLoading = false;
          }
        });
      }
    });
  }

  removerAdmin(usuario: UsuarioResponseDTO): void {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      data: {
        titulo: 'Remover privilégio de Admin',
        mensagem: `Deseja revogar o acesso de administrador de ${usuario.nome || usuario.email}?`,
        botaoConfirmar: 'Revogar'
      } as ConfirmDialogData
    });

    dialogRef.afterClosed().subscribe((confirmado) => {
      if (confirmado) {
        this.isLoading = true;
        this.usuarioService.demote(usuario.id).subscribe({
          next: () => {
            this.snackBar.open(`Acesso de Administrador revogado para ${usuario.nome}.`, 'OK', { duration: 4000 });
            this.carregarUsuarios();
          },
          error: () => {
            this.isLoading = false;
          }
        });
      }
    });
  }

  excluirUsuario(usuario: UsuarioResponseDTO): void {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      data: {
        titulo: 'Excluir Conta de Usuário',
        mensagem: `Tem certeza que deseja excluir permanentemente a conta de ${usuario.nome || usuario.email}? Esta ação não pode ser desfeita.`,
        botaoConfirmar: 'Excluir Conta'
      } as ConfirmDialogData
    });

    dialogRef.afterClosed().subscribe((confirmado) => {
      if (confirmado) {
        this.isLoading = true;
        this.usuarioService.delete(usuario.id).subscribe({
          next: () => {
            this.snackBar.open('Conta de usuário excluída com sucesso.', 'OK', { duration: 4000 });
            this.carregarUsuarios();
          },
          error: () => {
            this.isLoading = false;
          }
        });
      }
    });
  }
}

