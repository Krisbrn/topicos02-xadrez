import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatProgressBarModule } from '@angular/material/progress-bar';

import { CupomDescontoRequestDTO, TipoCupomDesconto } from '../../../core/models/cupom.model';
import { CupomService } from '../../../core/services/cupom.service';
import { applyServerValidationErrors } from '../../../shared/utils/form-error.utils';

@Component({
  selector: 'app-cupom-form',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatSlideToggleModule,
    MatCheckboxModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule
  ],
  templateUrl: './cupom-form.component.html',
  styleUrls: ['./cupom-form.component.css']
})
export class CupomFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly cupomService = inject(CupomService);
  private readonly snackBar = inject(MatSnackBar);

  form!: FormGroup;
  cupomId: number | null = null;
  isEditMode = false;
  isLoading = false;
  isSubmitting = false;

  readonly tiposCupom: TipoCupomDesconto[] = ['FIXO', 'PERCENTUAL', 'FRETEGRATIS'];

  ngOnInit(): void {
    this.initForm();
    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam) {
      this.cupomId = Number(idParam);
      this.isEditMode = true;
      this.carregarCupom(this.cupomId);
    }
  }

  private initForm(): void {
    this.form = this.fb.group({
      codigo: ['', [Validators.required, Validators.minLength(3)]],
      tipo: ['FIXO', [Validators.required]],
      dataValidade: [null, [Validators.required]],
      ativo: [true],
      usoMaximo: [100, [Validators.required, Validators.min(1)]],
      porUsuario: [false],
      valor: [10, [Validators.required, Validators.min(0)]]
    });
  }

  private carregarCupom(id: number): void {
    this.isLoading = true;
    this.cupomService.findById(id).subscribe({
      next: (cupom) => {
        this.form.patchValue({
          codigo: cupom.codigo,
          tipo: cupom.tipo,
          dataValidade: cupom.dataValidade ? new Date(cupom.dataValidade + 'T00:00:00') : null,
          ativo: cupom.ativo,
          usoMaximo: cupom.usoMaximo,
          porUsuario: cupom.porUsuario,
          valor: cupom.valor
        });
        this.isLoading = false;
      },
      error: () => {
        this.isLoading = false;
        this.router.navigate(['/admin/cupom']);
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

    let dataStr = '';
    if (formVal.dataValidade instanceof Date) {
      const d = formVal.dataValidade;
      const ano = d.getFullYear();
      const mes = String(d.getMonth() + 1).padStart(2, '0');
      const dia = String(d.getDate()).padStart(2, '0');
      dataStr = `${ano}-${mes}-${dia}`;
    } else {
      dataStr = formVal.dataValidade;
    }

    const payload: CupomDescontoRequestDTO = {
      codigo: formVal.codigo,
      tipo: formVal.tipo,
      dataValidade: dataStr,
      ativo: !!formVal.ativo,
      usoMaximo: Number(formVal.usoMaximo),
      porUsuario: !!formVal.porUsuario,
      valor: Number(formVal.valor)
    };

    const action$: import('rxjs').Observable<unknown> = this.isEditMode
      ? this.cupomService.update(this.cupomId!, payload)
      : this.cupomService.create(payload);

    action$.subscribe({
      next: () => {
        this.snackBar.open(`Cupom ${this.isEditMode ? 'atualizado' : 'criado'} com sucesso!`, 'OK', { duration: 3500 });
        this.isSubmitting = false;
        this.router.navigate(['/admin/cupom']);
      },
      error: (err: any) => {
        this.isSubmitting = false;
        if (err.status === 422 || err.status === 409) {
          applyServerValidationErrors(this.form, err.error);
        }
      }
    });
  }
}
