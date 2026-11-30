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

import { EnumItem, PecaRequestDTO } from '../../../core/models/peca.model';
import { MaterialAdminResponseDTO } from '../../../core/models/material.model';
import { TemaResponseDTO } from '../../../core/models/tema.model';
import { PecaService } from '../../../core/services/peca.service';
import { MaterialService } from '../../../core/services/material.service';
import { TemaService } from '../../../core/services/tema.service';
import { ImageUploadComponent } from '../../../shared/components/image-upload/image-upload.component';
import { applyServerValidationErrors } from '../../../shared/utils/form-error.utils';

@Component({
  selector: 'app-peca-form',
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
  templateUrl: './peca-form.component.html',
  styleUrls: ['./peca-form.component.css']
})
export class PecaFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly pecaService = inject(PecaService);
  private readonly materialService = inject(MaterialService);
  private readonly temaService = inject(TemaService);
  private readonly snackBar = inject(MatSnackBar);

  form!: FormGroup;
  pecaId: number | null = null;
  isEditMode = false;
  isLoading = false;
  isSubmitting = false;

  cores: EnumItem[] = [];
  tipos: EnumItem[] = [];
  materiais: MaterialAdminResponseDTO[] = [];
  temas: TemaResponseDTO[] = [];

  existingImageUrl: string | null = null;
  selectedImageFile: File | null = null;
  removeExistingImage = false;

  ngOnInit(): void {
    this.initForm();
    this.carregarSelects();

    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam) {
      this.pecaId = Number(idParam);
      this.isEditMode = true;
      this.carregarPeca(this.pecaId);
    }
  }

  private initForm(): void {
    this.form = this.fb.group({
      corId: [null, [Validators.required]],
      tipoId: [null, [Validators.required]],
      materialId: [null, [Validators.required]],
      diametroCm: [null, [Validators.required, Validators.min(0.01)]],
      alturaCm: [null, [Validators.required, Validators.min(0.01)]],
      personagem: ['', [Validators.maxLength(100)]],
      temaId: [null]
    });
  }

  private carregarSelects(): void {
    this.pecaService.findCores().subscribe({
      next: (dados) => (this.cores = dados)
    });

    this.pecaService.findTipos().subscribe({
      next: (dados) => (this.tipos = dados)
    });

    this.materialService.findAll().subscribe({
      next: (dados) => (this.materiais = dados)
    });

    this.temaService.findAll().subscribe({
      next: (dados) => (this.temas = dados)
    });
  }

  private carregarPeca(id: number): void {
    this.isLoading = true;
    this.pecaService.findById(id).subscribe({
      next: (peca) => {
        // Encontrar os IDs correspondentes à cor e tipo caso venham por nome
        const corEncontrada = this.cores.find((c) => c.nome.toLowerCase() === peca.cor?.toLowerCase());
        const tipoEncontrado = this.tipos.find((t) => t.nome.toLowerCase() === peca.tipo?.toLowerCase());

        this.form.patchValue({
          corId: corEncontrada ? corEncontrada.id : (peca.cor === 'Branco' ? 2 : 1),
          tipoId: tipoEncontrado ? tipoEncontrado.id : null,
          materialId: peca.material ? peca.material.id : null,
          diametroCm: peca.diametroCm,
          alturaCm: peca.alturaCm,
          personagem: peca.personagem ?? '',
          temaId: peca.tema ? peca.tema.id : null
        });
        this.existingImageUrl = peca.imagemUrl ?? null;
        this.isLoading = false;
      },
      error: () => {
        this.isLoading = false;
        this.router.navigate(['/admin/peca']);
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
      this.snackBar.open('Preencha todos os campos obrigatórios com valores válidos.', 'Fechar', { duration: 3500 });
      return;
    }

    this.isSubmitting = true;
    const formVal = this.form.value;

    const payload: PecaRequestDTO = {
      corId: Number(formVal.corId),
      tipoId: Number(formVal.tipoId),
      materialId: Number(formVal.materialId),
      diametroCm: Number(formVal.diametroCm),
      alturaCm: Number(formVal.alturaCm),
      personagem: formVal.personagem?.trim() || null,
      temaId: formVal.temaId ? Number(formVal.temaId) : null
    };

    const save$: Observable<{ imageFailed: boolean; id: number }> = (
      this.isEditMode
        ? this.pecaService.update(this.pecaId!, payload).pipe(map(() => this.pecaId!))
        : this.pecaService.create(payload).pipe(map((criada) => criada.id))
    ).pipe(
      switchMap((id) => {
        if (this.selectedImageFile) {
          return this.pecaService.uploadImagem(id, this.selectedImageFile).pipe(
            map(() => ({ imageFailed: false, id })),
            catchError(() => of({ imageFailed: true, id }))
          );
        }
        if (this.isEditMode && this.removeExistingImage) {
          return this.pecaService.deleteImagem(id).pipe(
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
          this.snackBar.open('Peça salva, mas houve falha ao atualizar a imagem.', 'OK', { duration: 5000 });
          this.router.navigate(['/admin/peca/editar', id]);
          return;
        }
        this.snackBar.open(`Peça ${this.isEditMode ? 'atualizada' : 'cadastrada'} com sucesso!`, 'OK', { duration: 3500 });
        this.router.navigate(['/admin/peca']);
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
