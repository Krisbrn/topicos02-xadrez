import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { finalize } from 'rxjs';

import { AvaliacaoResponseDTO } from '../../../../core/models/avaliacao.model';
import { AvaliacaoService } from '../../../../core/services/avaliacao.service';
import { StarRatingComponent } from '../../../../shared/components/star-rating/star-rating.component';
import {
  MultiImageChangeEvent,
  MultiImageDropzoneComponent
} from '../../../../shared/components/multi-image-dropzone/multi-image-dropzone.component';
import { applyServerValidationErrors } from '../../../../shared/utils/form-error.utils';

export interface AvaliacaoFormDialogData {
  jogoId: number;
  jogoNome: string;
  avaliacaoExistente?: AvaliacaoResponseDTO | null;
}

@Component({
  selector: 'app-avaliacao-form-dialog',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressSpinnerModule,
    StarRatingComponent,
    MultiImageDropzoneComponent
  ],
  template: `
    <div class="dialog-header">
      <div>
        <h2 mat-dialog-title>
          {{ modoEdicao ? 'Editar avaliação' : 'Avaliar produto' }}
        </h2>
        <p class="dialog-subtitle">{{ data.jogoNome }}</p>
      </div>
      <button mat-icon-button type="button" [disabled]="salvando()" (click)="fechar()" aria-label="Fechar formulário">
        <mat-icon>close</mat-icon>
      </button>
    </div>

    <mat-dialog-content class="dialog-body">
      <form [formGroup]="form" class="review-form" (ngSubmit)="salvar()">
        <div class="verified-note">
          <mat-icon>verified</mat-icon>
          <span>Sua avaliação será publicada com o selo de <strong>Compra Verificada</strong>.</span>
        </div>

        <div class="rating-field">
          <label class="field-label">Sua nota *</label>
          <app-star-rating
            formControlName="nota"
            size="lg"
            [showDescriptiveLabel]="true"
          ></app-star-rating>
          @if (form.get('nota')?.touched && form.get('nota')?.invalid) {
            <span class="field-error">
              {{ form.get('nota')?.errors?.['serverError'] || 'Selecione de 1 a 5 estrelas.' }}
            </span>
          }
        </div>

        <mat-form-field appearance="outline">
          <mat-label>Título da avaliação (opcional)</mat-label>
          <input
            matInput
            formControlName="titulo"
            maxlength="120"
            placeholder="Ex.: Acabamento impecável e peças bem pesadas"
          />
          <mat-hint align="end">{{ (form.get('titulo')?.value || '').length }}/120</mat-hint>
          @if (form.get('titulo')?.errors?.['serverError']) {
            <mat-error>{{ form.get('titulo')?.errors?.['serverError'] }}</mat-error>
          } @else if (form.get('titulo')?.hasError('maxlength')) {
            <mat-error>Máximo de 120 caracteres.</mat-error>
          }
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Conte como foi sua experiência (opcional)</mat-label>
          <textarea
            matInput
            formControlName="comentario"
            rows="4"
            maxlength="2000"
            placeholder="Fale sobre a qualidade do tabuleiro, peso das peças, embalagem e entrega..."
          ></textarea>
          <mat-hint align="end">{{ (form.get('comentario')?.value || '').length }}/2000</mat-hint>
          @if (form.get('comentario')?.errors?.['serverError']) {
            <mat-error>{{ form.get('comentario')?.errors?.['serverError'] }}</mat-error>
          } @else if (form.get('comentario')?.hasError('maxlength')) {
            <mat-error>Máximo de 2000 caracteres.</mat-error>
          }
        </mat-form-field>

        <app-multi-image-dropzone
          label="Adicionar fotos do produto (opcional)"
          [maxFiles]="5"
          [disabled]="salvando()"
          [existingImages]="data.avaliacaoExistente?.imagens ?? []"
          (imagesChange)="onImagesChange($event)"
        ></app-multi-image-dropzone>

        @if (erroGlobal()) {
          <div class="global-error" role="alert">
            <mat-icon>error_outline</mat-icon>
            <span>{{ erroGlobal() }}</span>
          </div>
        }
      </form>
    </mat-dialog-content>

    <mat-dialog-actions align="end" class="dialog-actions">
      <button mat-button type="button" [disabled]="salvando()" (click)="fechar()">
        Cancelar
      </button>
      <button
        mat-flat-button
        color="primary"
        type="button"
        [disabled]="salvando()"
        (click)="salvar()"
      >
        @if (!salvando()) {
          <mat-icon matButtonIcon>send</mat-icon>
        }
        @if (salvando()) {
          <mat-spinner diameter="18"></mat-spinner>
          <span>Enviando...</span>
        } @else {
          <span>{{ modoEdicao ? 'Salvar alterações' : 'Publicar avaliação' }}</span>
        }
      </button>
    </mat-dialog-actions>
  `,
  styles: [`
    .dialog-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 12px;
      padding: 18px 20px 12px 24px;
      border-bottom: 1px solid #e2e8f0;
    }

    .dialog-header h2 {
      margin: 0;
      padding: 0;
      font-size: 1.2rem;
      font-weight: 700;
      color: #0f172a;
    }

    .dialog-header h2::before {
      display: none;
    }

    .dialog-subtitle {
      margin: 4px 0 0;
      font-size: 0.88rem;
      color: #64748b;
    }

    .dialog-body {
      padding: 20px 24px !important;
      max-height: 75vh;
    }

    .review-form {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .verified-note {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 10px 12px;
      border-radius: 10px;
      background-color: #f0fdf4;
      border: 1px solid #bbf7d0;
      color: #166534;
      font-size: 0.84rem;
    }

    .verified-note mat-icon {
      font-size: 18px;
      width: 18px;
      height: 18px;
      color: #16a34a;
      flex-shrink: 0;
    }

    .rating-field {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .field-label {
      font-size: 0.9rem;
      font-weight: 600;
      color: #1e293b;
    }

    .field-error {
      font-size: 0.8rem;
      color: #dc2626;
    }

    .global-error {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 10px 12px;
      border-radius: 8px;
      background-color: #fef2f2;
      border: 1px solid #fecaca;
      color: #b91c1c;
      font-size: 0.84rem;
    }

    .dialog-actions {
      border-top: 1px solid #e2e8f0;
    }

    @media (max-width: 600px) {
      .dialog-header {
        padding: 14px 12px 10px 16px;
      }

      .dialog-body {
        padding: 14px 16px !important;
      }
    }
  `]
})
export class AvaliacaoFormDialogComponent {
  readonly dialogRef = inject(MatDialogRef<AvaliacaoFormDialogComponent>);
  readonly data = inject<AvaliacaoFormDialogData>(MAT_DIALOG_DATA);
  private readonly fb = inject(FormBuilder);
  private readonly avaliacaoService = inject(AvaliacaoService);
  private readonly snackBar = inject(MatSnackBar);

  readonly modoEdicao = !!this.data.avaliacaoExistente;
  readonly salvando = signal<boolean>(false);
  readonly erroGlobal = signal<string | null>(null);

  private novasImagens: File[] = [];
  private removerImagemIds: number[] = [];

  readonly form = this.fb.group({
    nota: [
      this.data.avaliacaoExistente?.nota ?? 0,
      [Validators.required, Validators.min(1), Validators.max(5)]
    ],
    titulo: [this.data.avaliacaoExistente?.titulo ?? '', [Validators.maxLength(120)]],
    comentario: [this.data.avaliacaoExistente?.comentario ?? '', [Validators.maxLength(2000)]]
  });

  onImagesChange(event: MultiImageChangeEvent): void {
    this.novasImagens = event.newFiles;
    this.removerImagemIds = event.removedExistingIds;
  }

  salvar(): void {
    this.erroGlobal.set(null);
    this.form.markAllAsTouched();
    if (this.form.invalid || this.salvando()) {
      return;
    }

    const nota = Number(this.form.value.nota);
    const titulo = this.form.value.titulo ?? '';
    const comentario = this.form.value.comentario ?? '';

    this.salvando.set(true);

    const request$ = this.modoEdicao && this.data.avaliacaoExistente
      ? this.avaliacaoService.atualizar(this.data.avaliacaoExistente.id, {
          nota,
          titulo,
          comentario,
          removerImagemIds: this.removerImagemIds,
          novasImagens: this.novasImagens
        })
      : this.avaliacaoService.criar({
          jogoId: this.data.jogoId,
          nota,
          titulo,
          comentario,
          imagens: this.novasImagens
        });

    request$
      .pipe(finalize(() => this.salvando.set(false)))
      .subscribe({
        next: (resultado) => {
          this.snackBar.open(
            this.modoEdicao
              ? 'Avaliação atualizada com sucesso!'
              : 'Avaliação publicada com sucesso! Obrigado pelo feedback.',
            'OK',
            { duration: 3500 }
          );
          this.dialogRef.close(resultado);
        },
        error: (err: HttpErrorResponse) => {
          if (err.status === 422 && err.error) {
            const unhandled = applyServerValidationErrors(this.form, err.error);
            if (unhandled.length > 0) {
              this.erroGlobal.set(unhandled.join(' • '));
            }
          } else if (err.error?.detail) {
            this.erroGlobal.set(err.error.detail);
          } else {
            this.erroGlobal.set('Não foi possível salvar sua avaliação. Tente novamente.');
          }
        }
      });
  }

  fechar(): void {
    this.dialogRef.close(null);
  }
}
