import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Observable, catchError, map, of, switchMap } from 'rxjs';

import { TemaRequestDTO } from '../../../core/models/tema.model';
import { TemaService } from '../../../core/services/tema.service';
import { ImageUploadComponent } from '../../../shared/components/image-upload/image-upload.component';
import { applyServerValidationErrors } from '../../../shared/utils/form-error.utils';

@Component({
  selector: 'app-tema-form',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSlideToggleModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    ImageUploadComponent
  ],
  templateUrl: './tema-form.component.html',
  styleUrls: ['./tema-form.component.css']
})
export class TemaFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly temaService = inject(TemaService);
  private readonly snackBar = inject(MatSnackBar);

  form!: FormGroup;
  temaId: number | null = null;
  isEditMode = false;
  isLoading = false;
  isSubmitting = false;

  existingImageUrl: string | null = null;
  selectedImageFile: File | null = null;
  removeExistingImage = false;

  ngOnInit(): void {
    this.form = this.fb.group({
      nome: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
      slug: ['', [Validators.maxLength(120)]],
      descricao: ['', [Validators.maxLength(500)]],
      corDestaque: ['#1976d2', [Validators.maxLength(20)]],
      ordemExibicao: [0, [Validators.min(0)]],
      ativo: [true]
    });

    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam) {
      this.temaId = Number(idParam);
      this.isEditMode = true;
      this.carregarTema(this.temaId);
    }
  }

  private carregarTema(id: number): void {
    this.isLoading = true;
    this.temaService.findById(id).subscribe({
      next: (tema) => {
        this.form.patchValue({
          nome: tema.nome,
          slug: tema.slug,
          descricao: tema.descricao ?? '',
          corDestaque: tema.corDestaque || '#1976d2',
          ordemExibicao: tema.ordemExibicao ?? 0,
          ativo: tema.ativo
        });
        this.existingImageUrl = tema.imagemUrl ?? null;
        this.isLoading = false;
      },
      error: () => {
        this.isLoading = false;
        this.router.navigate(['/admin/tema']);
      }
    });
  }

  onImageSelected(file: File | null): void {
    this.selectedImageFile = file;
  }

  onImageRemoveChanged(remove: boolean): void {
    this.removeExistingImage = remove;
  }

  salvar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.isSubmitting = true;
    const v = this.form.value;

    const payload: TemaRequestDTO = {
      nome: v.nome,
      slug: v.slug?.trim() || null,
      descricao: v.descricao?.trim() || null,
      corDestaque: v.corDestaque?.trim() || '#1976d2',
      ordemExibicao: Number(v.ordemExibicao ?? 0),
      ativo: Boolean(v.ativo)
    };

    const save$: Observable<{ imageFailed: boolean; id: number }> = (
      this.isEditMode
        ? this.temaService.update(this.temaId!, payload).pipe(map(() => this.temaId!))
        : this.temaService.create(payload).pipe(map((criado) => criado.id))
    ).pipe(
      switchMap((id) => {
        if (this.selectedImageFile) {
          return this.temaService.uploadImagem(id, this.selectedImageFile).pipe(
            map(() => ({ imageFailed: false, id })),
            catchError(() => of({ imageFailed: true, id }))
          );
        }
        if (this.isEditMode && this.removeExistingImage) {
          return this.temaService.deleteImagem(id).pipe(
            map(() => ({ imageFailed: false, id })),
            catchError(() => of({ imageFailed: true, id }))
          );
        }
        return of({ imageFailed: false, id });
      })
    );

    save$.subscribe({
      next: ({ imageFailed, id }) => {
        this.isSubmitting = false;
        if (imageFailed) {
          this.snackBar.open('Tema salvo, mas houve falha ao atualizar o banner.', 'OK', {
            duration: 5000
          });
          this.router.navigate(['/admin/tema/editar', id]);
          return;
        }
        this.snackBar.open(`Tema ${this.isEditMode ? 'atualizado' : 'cadastrado'} com sucesso!`, 'OK', {
          duration: 3500
        });
        this.router.navigate(['/admin/tema']);
      },
      error: (err: any) => {
        this.isSubmitting = false;
        if (err.status === 422) {
          applyServerValidationErrors(this.form, err.error);
        }
      }
    });
  }
}
