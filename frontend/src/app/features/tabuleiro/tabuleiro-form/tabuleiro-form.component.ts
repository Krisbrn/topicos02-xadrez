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
import { Observable, catchError, map, of, switchMap } from 'rxjs';

import { TabuleiroRequestDTO } from '../../../core/models/tabuleiro.model';
import { MaterialAdminResponseDTO } from '../../../core/models/material.model';
import { FabricanteResponseDTO } from '../../../core/models/fabricante.model';
import { TemaResponseDTO } from '../../../core/models/tema.model';
import { TabuleiroService } from '../../../core/services/tabuleiro.service';
import { MaterialService } from '../../../core/services/material.service';
import { FabricanteService } from '../../../core/services/fabricante.service';
import { TemaService } from '../../../core/services/tema.service';
import { ImageUploadComponent } from '../../../shared/components/image-upload/image-upload.component';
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
    MatProgressBarModule,
    ImageUploadComponent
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
  private readonly temaService = inject(TemaService);
  private readonly snackBar = inject(MatSnackBar);

  form!: FormGroup;
  tabuleiroId: number | null = null;
  isEditMode = false;
  isLoading = false;
  isSubmitting = false;

  materiais: MaterialAdminResponseDTO[] = [];
  fabricantes: FabricanteResponseDTO[] = [];
  temas: TemaResponseDTO[] = [];

  existingImageUrl: string | null = null;
  selectedImageFile: File | null = null;
  removeExistingImage = false;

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
      nomeTematico: ['', [Validators.maxLength(120)]],
      materialId: [null, [Validators.required]],
      fabricanteId: [null, [Validators.required]],
      custoProducao: [null, [Validators.required, Validators.min(0.01)]],
      temaId: [null]
    });
  }

  private carregarSelects(): void {
    this.materialService.findAll().subscribe({
      next: (dados) => (this.materiais = dados)
    });

    this.fabricanteService.findAll().subscribe({
      next: (dados) => (this.fabricantes = dados)
    });

    this.temaService.findAll().subscribe({
      next: (dados) => (this.temas = dados)
    });
  }

  private carregarTabuleiro(id: number): void {
    this.isLoading = true;
    this.tabuleiroService.findById(id).subscribe({
      next: (tab) => {
        this.form.patchValue({
          tamanho: tab.tamanho,
          nomeTematico: tab.nomeTematico ?? '',
          materialId: tab.material ? tab.material.id : null,
          fabricanteId: tab.fabricante ? tab.fabricante.id : null,
          custoProducao: tab.custoProducao,
          temaId: tab.tema ? tab.tema.id : null
        });
        this.existingImageUrl = tab.imagemUrl ?? null;
        this.isLoading = false;
      },
      error: () => {
        this.isLoading = false;
        this.router.navigate(['/admin/tabuleiro']);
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
      this.snackBar.open('Preencha os campos obrigatórios corretamente.', 'Fechar', { duration: 3500 });
      return;
    }

    this.isSubmitting = true;
    const formVal = this.form.value;

    const payload: TabuleiroRequestDTO = {
      tamanho: formVal.tamanho,
      nomeTematico: formVal.nomeTematico?.trim() || null,
      materialId: Number(formVal.materialId),
      fabricanteId: Number(formVal.fabricanteId),
      custoProducao: Number(formVal.custoProducao),
      temaId: formVal.temaId ? Number(formVal.temaId) : null
    };

    const save$: Observable<{ imageFailed: boolean; id: number }> = (
      this.isEditMode
        ? this.tabuleiroService.update(this.tabuleiroId!, payload).pipe(map(() => this.tabuleiroId!))
        : this.tabuleiroService.create(payload).pipe(map((criado) => criado.id))
    ).pipe(
      switchMap((id) => {
        if (this.selectedImageFile) {
          return this.tabuleiroService.uploadImagem(id, this.selectedImageFile).pipe(
            map(() => ({ imageFailed: false, id })),
            catchError(() => of({ imageFailed: true, id }))
          );
        }
        if (this.isEditMode && this.removeExistingImage) {
          return this.tabuleiroService.deleteImagem(id).pipe(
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
          this.snackBar.open('Tabuleiro salvo, mas houve falha ao atualizar a imagem.', 'OK', { duration: 5000 });
          this.router.navigate(['/admin/tabuleiro/editar', id]);
          return;
        }
        this.snackBar.open(`Tabuleiro ${this.isEditMode ? 'atualizado' : 'cadastrado'} com sucesso!`, 'OK', { duration: 3500 });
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
