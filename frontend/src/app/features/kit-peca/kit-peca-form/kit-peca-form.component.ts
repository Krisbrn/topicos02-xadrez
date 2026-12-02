import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  AbstractControl,
  FormArray,
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators
} from '@angular/forms';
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
import { Observable, catchError, map, of, switchMap } from 'rxjs';

import { FabricanteResponseDTO } from '../../../core/models/fabricante.model';
import { KitPecaRequestDTO } from '../../../core/models/kit-peca.model';
import { PecaResponseDTO } from '../../../core/models/peca.model';
import { TemaResponseDTO } from '../../../core/models/tema.model';
import { KitPecaService } from '../../../core/services/kit-peca.service';
import { FabricanteService } from '../../../core/services/fabricante.service';
import { PecaService } from '../../../core/services/peca.service';
import { TemaService } from '../../../core/services/tema.service';
import { ImageUploadComponent } from '../../../shared/components/image-upload/image-upload.component';
import { applyServerValidationErrors } from '../../../shared/utils/form-error.utils';

function nonBlankValidator(control: AbstractControl): ValidationErrors | null {
  const value = control.value;
  if (typeof value === 'string' && value.length > 0 && value.trim().length === 0) {
    return { whitespace: true };
  }
  return null;
}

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
    MatTooltipModule,
    ImageUploadComponent
  ],
  templateUrl: './kit-peca-form.component.html',
  styleUrls: ['./kit-peca-form.component.css']
})
export class KitPecaFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly kitService = inject(KitPecaService);
  private readonly fabricanteService = inject(FabricanteService);
  private readonly pecaService = inject(PecaService);
  private readonly temaService = inject(TemaService);
  private readonly snackBar = inject(MatSnackBar);

  form!: FormGroup;
  kitId: number | null = null;
  isEditMode = false;
  isLoading = false;
  isSubmitting = false;

  fabricantes: FabricanteResponseDTO[] = [];
  pecas: PecaResponseDTO[] = [];
  temas: TemaResponseDTO[] = [];

  existingImageUrl: string | null = null;
  selectedImageFile: File | null = null;
  removeExistingImage = false;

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
      nome: ['', [Validators.required, nonBlankValidator, Validators.maxLength(120)]],
      temaId: [null],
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
    this.fabricanteService.findAll().subscribe({
      next: (dados) => (this.fabricantes = dados)
    });

    this.pecaService.findAll().subscribe({
      next: (dados) => (this.pecas = dados)
    });

    this.temaService.findAll().subscribe({
      next: (dados) => (this.temas = dados)
    });
  }

  private carregarDadosKit(id: number): void {
    this.isLoading = true;
    this.kitService.findById(id).subscribe({
      next: (kit) => {
        this.form.patchValue({
          nome: kit.nome ?? '',
          temaId: kit.tema?.id ?? null,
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

        this.existingImageUrl = kit.imagemUrl ?? null;
        this.isLoading = false;
      },
      error: () => {
        this.isLoading = false;
        this.router.navigate(['/admin/kit-peca']);
      }
    });
  }

  cancelar(): void {
    this.router.navigate(['/admin/kit-peca']);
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
      this.snackBar.open('Por favor, preencha todos os campos obrigatórios corretamente.', 'Fechar', {
        duration: 3500,
        horizontalPosition: 'end',
        verticalPosition: 'top'
      });
      return;
    }

    this.isSubmitting = true;

    const payload: KitPecaRequestDTO = {
      nome: String(this.form.value.nome).trim(),
      temaId: this.form.value.temaId ? Number(this.form.value.temaId) : null,
      fabricanteId: Number(this.form.value.fabricanteId),
      custoProducao: Number(this.form.value.custoProducao),
      itens: this.itensFormArray.value.map((item: { pecaId: number; quantidade: number }) => ({
        pecaId: Number(item.pecaId),
        quantidade: Number(item.quantidade)
      }))
    };

    const save$: Observable<{ imageFailed: boolean; id: number }> = (
      this.isEditMode
        ? this.kitService.update(this.kitId!, payload).pipe(map(() => this.kitId!))
        : this.kitService.create(payload).pipe(map((criado) => criado.id))
    ).pipe(
      switchMap((id) => {
        if (this.selectedImageFile) {
          return this.kitService.uploadImagem(id, this.selectedImageFile).pipe(
            map(() => ({ imageFailed: false, id })),
            catchError(() => of({ imageFailed: true, id }))
          );
        }
        if (this.isEditMode && this.removeExistingImage) {
          return this.kitService.deleteImagem(id).pipe(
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
          this.snackBar.open(
            'Kit de peças salvo, mas houve falha ao atualizar a imagem.',
            'Fechar',
            {
              duration: 5000,
              horizontalPosition: 'end',
              verticalPosition: 'top'
            }
          );
          this.router.navigate(['/admin/kit-peca/editar', id]);
          return;
        }
        this.snackBar.open(
          `Kit de peças ${this.isEditMode ? 'atualizado' : 'cadastrado'} com sucesso!`,
          'Fechar',
          {
            duration: 4000,
            horizontalPosition: 'end',
            verticalPosition: 'top'
          }
        );
        this.router.navigate(['/admin/kit-peca']);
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
