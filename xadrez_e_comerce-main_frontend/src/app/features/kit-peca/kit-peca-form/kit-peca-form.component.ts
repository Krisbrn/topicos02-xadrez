import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormArray, FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatDividerModule } from '@angular/material/divider';
import { MatTooltipModule } from '@angular/material/tooltip';

import { FabricanteResponse, KitPecaRequest, PecaResponse } from '../../../core/models/kit-peca.model';
import { KitPecaService } from '../../../core/services/kit-peca.service';

@Component({
  selector: 'app-kit-peca-form',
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
    MatSnackBarModule,
    MatProgressBarModule,
    MatDividerModule,
    MatTooltipModule
  ],
  templateUrl: './kit-peca-form.component.html',
  styleUrls: ['./kit-peca-form.component.css']
})
export class KitPecaFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly kitService = inject(KitPecaService);
  private readonly snackBar = inject(MatSnackBar);

  form!: FormGroup;
  kitId: number | null = null;
  isEditMode = false;
  isLoading = false;
  isSubmitting = false;

  fabricantes: FabricanteResponse[] = [];
  pecas: PecaResponse[] = [];

  get itensFormArray(): FormArray {
    return this.form.get('itens') as FormArray;
  }

  ngOnInit(): void {
    this.initForm();
    this.carregarOpcoesAuxiliares();

    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam) {
      this.kitId = Number(idParam);
      this.isEditMode = true;
      this.carregarDadosKit(this.kitId);
    }
  }

  private initForm(): void {
    this.form = this.fb.group({
      fabricanteId: [null, [Validators.required, Validators.min(1)]],
      custoProducao: [null, [Validators.required, Validators.min(0.01)]],
      itens: this.fb.array([])
    });

    // Inicia com pelo menos 1 item por padrão
    this.adicionarItem();
  }

  criarItemFormGroup(pecaId: number | null = null, quantidade: number = 1): FormGroup {
    return this.fb.group({
      pecaId: [pecaId, [Validators.required, Validators.min(1)]],
      quantidade: [quantidade, [Validators.required, Validators.min(1)]]
    });
  }

  adicionarItem(pecaId: number | null = null, quantidade: number = 1): void {
    this.itensFormArray.push(this.criarItemFormGroup(pecaId, quantidade));
  }

  removerItem(index: number): void {
    if (this.itensFormArray.length > 1) {
      this.itensFormArray.removeAt(index);
    } else {
      this.snackBar.open('O kit de peças deve conter no mínimo 1 item.', 'Fechar', {
        duration: 3000,
        horizontalPosition: 'end',
        verticalPosition: 'top'
      });
    }
  }

  private carregarOpcoesAuxiliares(): void {
    this.kitService.findFabricantes().subscribe({
      next: (dados) => (this.fabricantes = dados),
      error: () => console.warn('Não foi possível listar fabricantes. Uso de ID manual habilitado.')
    });

    this.kitService.findPecas().subscribe({
      next: (dados) => (this.pecas = dados),
      error: () => console.warn('Não foi possível listar peças. Uso de ID manual habilitado.')
    });
  }

  private carregarDadosKit(id: number): void {
    this.isLoading = true;
    this.kitService.findById(id).subscribe({
      next: (kit) => {
        this.form.patchValue({
          fabricanteId: kit.fabricante?.id ?? null,
          custoProducao: kit.custoProducao
        });

        this.itensFormArray.clear();
        if (kit.itens && kit.itens.length > 0) {
          kit.itens.forEach((item) => {
            this.adicionarItem(item.peca?.id ?? null, item.quantidade);
          });
        } else {
          this.adicionarItem();
        }

        this.isLoading = false;
      },
      error: (err) => {
        console.error('Erro ao buscar kit de peças', err);
        this.snackBar.open('Não foi possível carregar os dados do kit.', 'Fechar', {
          duration: 4000,
          horizontalPosition: 'end',
          verticalPosition: 'top'
        });
        this.router.navigate(['/kits']);
      }
    });
  }

  salvar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.snackBar.open('Por favor, preencha todos os campos obrigatórios corretamente.', 'Fechar', {
        duration: 3500,
        horizontalPosition: 'end',
        verticalPosition: 'top'
      });
      return;
    }

    this.isSubmitting = true;

    const payload: KitPecaRequest = {
      fabricanteId: Number(this.form.value.fabricanteId),
      custoProducao: Number(this.form.value.custoProducao),
      itens: this.itensFormArray.value.map((item: { pecaId: number; quantidade: number }) => ({
        pecaId: Number(item.pecaId),
        quantidade: Number(item.quantidade)
      }))
    };

    if (this.isEditMode && this.kitId) {
      this.kitService.update(this.kitId, payload).subscribe({
        next: () => {
          this.snackBar.open('Kit de peças atualizado com sucesso!', 'Fechar', {
            duration: 3000,
            horizontalPosition: 'end',
            verticalPosition: 'top'
          });
          this.router.navigate(['/kits']);
        },
        error: (err) => {
          console.error('Erro ao atualizar kit de peças', err);
          const msg = err.error?.message || 'Erro ao atualizar kit de peças. Verifique os dados.';
          this.snackBar.open(msg, 'Fechar', {
            duration: 4000,
            horizontalPosition: 'end',
            verticalPosition: 'top'
          });
          this.isSubmitting = false;
        }
      });
    } else {
      this.kitService.create(payload).subscribe({
        next: () => {
          this.snackBar.open('Kit de peças cadastrado com sucesso!', 'Fechar', {
            duration: 3000,
            horizontalPosition: 'end',
            verticalPosition: 'top'
          });
          this.router.navigate(['/kits']);
        },
        error: (err) => {
          console.error('Erro ao cadastrar kit de peças', err);
          const msg = err.error?.message || 'Erro ao cadastrar kit de peças. Verifique os dados.';
          this.snackBar.open(msg, 'Fechar', {
            duration: 4000,
            horizontalPosition: 'end',
            verticalPosition: 'top'
          });
          this.isSubmitting = false;
        }
      });
    }
  }

  cancelar(): void {
    this.router.navigate(['/kits']);
  }
}
