import { Component, inject } from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

export type ConfirmDialogColor = 'primary' | 'warn';

export interface ConfirmDialogData {
  titulo: string;
  mensagem: string;
  botaoConfirmar?: string;
  botaoCancelar?: string;
  cor?: ConfirmDialogColor;
  icone?: string;
  iconeTitulo?: string;
}

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [MatDialogModule, MatButtonModule, MatIconModule],
  template: `
    <h2 mat-dialog-title class="dialog-title">
      <mat-icon
        class="dialog-title-icon"
        [color]="cor"
        [class.mat-warn]="cor === 'warn'"
        [class.mat-primary]="cor === 'primary'"
      >{{ iconeTitulo }}</mat-icon>
      <span>{{ data.titulo }}</span>
    </h2>
    <mat-dialog-content class="dialog-content">
      <p class="dialog-message">{{ data.mensagem }}</p>
    </mat-dialog-content>
    <mat-dialog-actions align="end" class="dialog-actions">
      <button mat-button mat-dialog-close type="button">
        {{ data.botaoCancelar || 'Cancelar' }}
      </button>
      <button
        mat-flat-button
        [color]="cor"
        [class.mat-warn]="cor === 'warn'"
        [mat-dialog-close]="true"
        type="button"
      >
        <mat-icon matButtonIcon>{{ iconeConfirmar }}</mat-icon>
        <span>{{ data.botaoConfirmar || 'Excluir' }}</span>
      </button>
    </mat-dialog-actions>
  `,
  styles: [`
    .dialog-title {
      display: flex;
      align-items: center;
      gap: 10px;
      margin: 0;
      padding: 20px 24px 8px;
      font-size: 1.25rem;
      font-weight: 600;
      line-height: 1.3;
    }

    .dialog-title::before {
      display: none;
    }

    .dialog-title-icon {
      flex-shrink: 0;
    }

    .dialog-content {
      padding: 8px 24px 12px !important;
    }

    .dialog-message {
      font-size: 0.95rem;
      line-height: 1.5;
      color: #4b5563;
      margin: 0;
    }

    .dialog-actions {
      padding: 16px 24px 20px;
      gap: 12px;
    }
  `]
})
export class ConfirmDialogComponent {
  readonly dialogRef = inject(MatDialogRef<ConfirmDialogComponent>);
  readonly data = inject<ConfirmDialogData>(MAT_DIALOG_DATA);

  get cor(): ConfirmDialogColor {
    return this.data.cor ?? 'warn';
  }

  get iconeTitulo(): string {
    if (this.data.iconeTitulo) {
      return this.data.iconeTitulo;
    }
    return this.cor === 'warn' ? 'warning' : 'help_outline';
  }

  get iconeConfirmar(): string {
    if (this.data.icone) {
      return this.data.icone;
    }
    return this.cor === 'warn' ? 'delete' : 'check_circle';
  }
}
