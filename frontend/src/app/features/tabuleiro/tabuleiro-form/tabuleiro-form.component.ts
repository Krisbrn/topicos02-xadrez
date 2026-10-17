import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatProgressBarModule } from '@angular/material/progress-bar';

import { TabuleiroRequestDTO } from '../../../core/models/tabuleiro.model';
import { MaterialAdminResponseDTO } from '../../../core/models/material.model';
import { FabricanteResponseDTO } from '../../../core/models/fabricante.model';
import { TabuleiroService } from '../../../core/services/tabuleiro.service';
import { MaterialService } from '../../../core/services/material.service';
import { FabricanteService } from '../../../core/services/fabricante.service';
import { applyServerValidationErrors } from '../../../shared/utils/form-error.utils';

@Component({
  selector: 'app-tabuleiro-form',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule
  ],
  templateUrl: './tabuleiro-form.component.html',
  styleUrls: ['./tabuleiro-form.component.css']
})
export class TabuleiroFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly tabuleiroService = inject(TabuleiroService);
  private readonly materialService = inject(MaterialService);
  private readonly fabricanteService = inject(FabricanteService);
  private readonly snackBar = inject(MatSnackBar);

  form!: FormGroup;
  tabuleiroId: number | null = null;
  isEditMode = false;
  isLoading = false;
  isSubmitting = false;

  materiais: MaterialAdminResponseDTO[] = [];
  fabricantes: FabricanteResponseDTO[] = [];

  ngOnInit(): void {
    this.initForm();
    this.carregarSelects();

    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam) {
      this.tabuleiroId = Number(idParam);
      this.isEditMode = true;
      this.carregarTabuleiro(this.tabuleiroId);
    }
  }

  private initForm(): void {
    this.form = this.fb.group({
      tamanho: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(50)]],
      materialId: [null, [Validators.required]],
      fabricanteId: [null, [Validators.required]],
      custoProducao: [null, [Validators.required, Validators.min(0.01)]]
    });
  }

  private carregarSelects(): void {
    this.materialService.findAll().subscribe({
      next: (dados) => (this.materiais = dados)
    });

    this.fabricanteService.findAll().subscribe({
      next: (dados) => (this.fabricantes = dados)
    });
  }

  private carregarTabuleiro(id: number): void {
    this.isLoading = true;
    this.tabuleiroService.findById(id).subscribe({
      next: (tab) => {
        this.form.patchValue({
          tamanho: tab.tamanho,
          materialId: tab.material ? tab.material.id : null,
          fabricanteId: tab.fabricante ? tab.fabricante.id : null,
          custoProducao: tab.custoProducao
        });
        this.isLoading = false;
      },
      error: () => {
        this.isLoading = false;
        this.router.navigate(['/admin/tabuleiro']);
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
    const formVal = this.form.value;

    const payload: TabuleiroRequestDTO = {
      tamanho: formVal.tamanho,
      materialId: Number(formVal.materialId),
      fabricanteId: Number(formVal.fabricanteId),
      custoProducao: Number(formVal.custoProducao)
    };

    const action$: import('rxjs').Observable<unknown> = this.isEditMode
      ? this.tabuleiroService.update(this.tabuleiroId!, payload)
      : this.tabuleiroService.create(payload);

    action$.subscribe({
      next: () => {
        this.snackBar.open(`Tabuleiro ${this.isEditMode ? 'atualizado' : 'cadastrado'} com sucesso!`, 'OK', { duration: 3500 });
        this.isSubmitting = false;
        this.router.navigate(['/admin/tabuleiro']);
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
