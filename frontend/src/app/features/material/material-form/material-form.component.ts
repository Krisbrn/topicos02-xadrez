import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatProgressBarModule } from '@angular/material/progress-bar';

import { MaterialRequestDTO } from '../../../core/models/material.model';
import { MaterialService } from '../../../core/services/material.service';
import { applyServerValidationErrors } from '../../../shared/utils/form-error.utils';

@Component({
  selector: 'app-material-form',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule
  ],
  templateUrl: './material-form.component.html',
  styleUrls: ['./material-form.component.css']
})
export class MaterialFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly materialService = inject(MaterialService);
  private readonly snackBar = inject(MatSnackBar);

  form!: FormGroup;
  materialId: number | null = null;
  isEditMode = false;
  isLoading = false;
  isSubmitting = false;

  ngOnInit(): void {
    this.initForm();
    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam) {
      this.materialId = Number(idParam);
      this.isEditMode = true;
      this.carregarMaterial(this.materialId);
    }
  }

  private initForm(): void {
    this.form = this.fb.group({
      nome: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(100)]]
    });
  }

  private carregarMaterial(id: number): void {
    this.isLoading = true;
    this.materialService.findById(id).subscribe({
      next: (mat) => {
        this.form.patchValue({
          nome: mat.nome
        });
        this.isLoading = false;
      },
      error: () => {
        this.isLoading = false;
        this.router.navigate(['/admin/material']);
      }
    });
  }

  salvar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.snackBar.open('Informe um nome válido com 3 a 100 caracteres.', 'Fechar', { duration: 3500 });
      return;
    }

    this.isSubmitting = true;
    const payload: MaterialRequestDTO = this.form.value;

    const action$: import('rxjs').Observable<unknown> = this.isEditMode
      ? this.materialService.update(this.materialId!, payload)
      : this.materialService.create(payload);

    action$.subscribe({
      next: () => {
        this.snackBar.open(`Material ${this.isEditMode ? 'atualizado' : 'cadastrado'} com sucesso!`, 'OK', { duration: 3500 });
        this.isSubmitting = false;
        this.router.navigate(['/admin/material']);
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
