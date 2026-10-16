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

import { FabricanteRequestDTO } from '../../../core/models/fabricante.model';
import { FabricanteService } from '../../../core/services/fabricante.service';
import { MaskDirective } from '../../../shared/directives/mask.directive';
import { applyServerValidationErrors } from '../../../shared/utils/form-error.utils';

@Component({
  selector: 'app-fabricante-form',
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
    MatProgressBarModule,
    MaskDirective
  ],
  templateUrl: './fabricante-form.component.html',
  styleUrls: ['./fabricante-form.component.css']
})
export class FabricanteFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly fabricanteService = inject(FabricanteService);
  private readonly snackBar = inject(MatSnackBar);

  form!: FormGroup;
  fabricanteId: number | null = null;
  isEditMode = false;
  isLoading = false;
  isSubmitting = false;

  ngOnInit(): void {
    this.initForm();
    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam) {
      this.fabricanteId = Number(idParam);
      this.isEditMode = true;
      this.carregarFabricante(this.fabricanteId);
    }
  }

  private initForm(): void {
    this.form = this.fb.group({
      nome: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(100)]],
      cnpj: ['', [Validators.required]],
      telefone: ['', [Validators.required]]
    });
  }

  private carregarFabricante(id: number): void {
    this.isLoading = true;
    this.fabricanteService.findById(id).subscribe({
      next: (fab) => {
        this.form.patchValue({
          nome: fab.nome,
          cnpj: fab.cnpj,
          telefone: fab.telefone
        });
        this.isLoading = false;
      },
      error: () => {
        this.isLoading = false;
        this.router.navigate(['/admin/fabricante']);
      }
    });
  }

  salvar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.snackBar.open('Preencha os campos obrigatórios corretamente.', 'Fechar', { duration: 3500 });
      return;
    }

    this.isSubmitting = true;
    const payload: FabricanteRequestDTO = this.form.value;

    const action$: import('rxjs').Observable<unknown> = this.isEditMode
      ? this.fabricanteService.update(this.fabricanteId!, payload)
      : this.fabricanteService.create(payload);

    action$.subscribe({
      next: () => {
        this.snackBar.open(`Fabricante ${this.isEditMode ? 'atualizado' : 'cadastrado'} com sucesso!`, 'OK', { duration: 3500 });
        this.isSubmitting = false;
        this.router.navigate(['/admin/fabricante']);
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
