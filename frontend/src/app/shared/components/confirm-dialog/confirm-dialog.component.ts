import { Component, inject } from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

export interface ConfirmDialogData {
  titulo: string;
  mensagem: string;
  botaoConfirmar?: string;
  botaoCancelar?: string;
}

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [MatDialogModule, MatButtonModule, MatIconModule],
  template: `
    <h2 mat-dialog-title class="dialog-title">
      <mat-icon color="warn">warning</mat-icon>
      <span>{{ data.titulo }}</span>
    </h2>
    <mat-dialog-content>
      <p class="dialog-message">{{ data.mensagem }}</p>
    </mat-dialog-content>
    <mat-dialog-actions align="end" class="dialog-actions">
      <button mat-button mat-dialog-close type="button">
        {{ data.botaoCancelar || 'Cancelar' }}
      </button>
      <button mat-flat-button color="warn" [mat-dialog-close]="true" type="button">
        <mat-icon matButtonIcon>delete</mat-icon>
        {{ data.botaoConfirmar || 'Excluir' }}
      </button>
    </mat-dialog-actions>
  `,
  styles: [`
    .dialog-title {
      display: flex;
      align-items: center;
      gap: 10px;
      font-size: 1.25rem;
      font-weight: 600;
    }
    .dialog-message {
      font-size: 0.95rem;
      color: #4b5563;
      margin: 8px 0;
    }
    .dialog-actions {
      padding: 12px 0 0 0;
      gap: 8px;
    }
  `]
})
export class ConfirmDialogComponent {
  readonly dialogRef = inject(MatDialogRef<ConfirmDialogComponent>);
  readonly data = inject<ConfirmDialogData>(MAT_DIALOG_DATA);
}

