import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatRadioModule } from '@angular/material/radio';
import { MatDividerModule } from '@angular/material/divider';
import { Observable, catchError, map, of, switchMap } from 'rxjs';

import { RelogioRequestDTO, TipoRelogio } from '../../../core/models/relogio.model';
import { EnumItem } from '../../../core/models/peca.model';
import { FabricanteResponseDTO } from '../../../core/models/fabricante.model';
import { RelogioService } from '../../../core/services/relogio.service';
import { FabricanteService } from '../../../core/services/fabricante.service';
import { ImageUploadComponent } from '../../../shared/components/image-upload/image-upload.component';
import { applyServerValidationErrors } from '../../../shared/utils/form-error.utils';

@Component({
  selector: 'app-relogio-form',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatSlideToggleModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    MatRadioModule,
    MatDividerModule,
    ImageUploadComponent
  ],
  templateUrl: './relogio-form.component.html',
  styleUrls: ['./relogio-form.component.css']
})
export class RelogioFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly relogioService = inject(RelogioService);
  private readonly fabricanteService = inject(FabricanteService);
  private readonly snackBar = inject(MatSnackBar);

  form!: FormGroup;
  relogioId: number | null = null;
  isEditMode = false;
  isLoading = false;
  isSubmitting = false;

  fabricantes: FabricanteResponseDTO[] = [];
  modosTempo: EnumItem[] = [];
  mecanismos: EnumItem[] = [];

  existingImageUrl: string | null = null;
  selectedImageFile: File | null = null;
  removeExistingImage = false;

  get tipoSelecionado(): TipoRelogio {
    return this.form.get('tipo')?.value;
  }

  ngOnInit(): void {
    this.initForm();
    this.carregarSelects();

    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam) {
      this.relogioId = Number(idParam);
      this.isEditMode = true;
      // Na edição, o campo tipo é imutável
      this.form.get('tipo')?.disable();
      this.carregarRelogio(this.relogioId);
    }
  }

  private initForm(): void {
    this.form = this.fb.group({
      tipo: ['DIGITAL', [Validators.required]],
      modelo: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
      dimensoes: ['', [Validators.required, Validators.maxLength(50)]],
      fabricanteId: [null, [Validators.required]],
      custoProducao: [null, [Validators.required, Validators.min(0.01)]],

      // Campos Digital
      incremento: [5],
      displayDuplo: [true],
      temBuzzer: [true],
      modoTempo: [[]],

      // Campos Analógico
      temBandeira: [true],
      necessitaPilha: [false],
      mecanismo: [1]
    });

    this.atualizarValidadoresPorTipo('DIGITAL');

    this.form.get('tipo')?.valueChanges.subscribe((tipo: TipoRelogio) => {
      this.atualizarValidadoresPorTipo(tipo);
    });
  }

  private atualizarValidadoresPorTipo(tipo: TipoRelogio): void {
    const incrementoCtrl = this.form.get('incremento');
    const displayDuploCtrl = this.form.get('displayDuplo');
    const temBuzzerCtrl = this.form.get('temBuzzer');
    const modoTempoCtrl = this.form.get('modoTempo');

    const temBandeiraCtrl = this.form.get('temBandeira');
    const necessitaPilhaCtrl = this.form.get('necessitaPilha');
    const mecanismoCtrl = this.form.get('mecanismo');

    if (tipo === 'DIGITAL') {
      incrementoCtrl?.setValidators([Validators.required, Validators.min(0)]);
      displayDuploCtrl?.setValidators([Validators.required]);
      temBuzzerCtrl?.setValidators([Validators.required]);
      modoTempoCtrl?.setValidators([Validators.required]);

      temBandeiraCtrl?.clearValidators();
      necessitaPilhaCtrl?.clearValidators();
      mecanismoCtrl?.clearValidators();
    } else {
      incrementoCtrl?.clearValidators();
      displayDuploCtrl?.clearValidators();
      temBuzzerCtrl?.clearValidators();
      modoTempoCtrl?.clearValidators();

      temBandeiraCtrl?.setValidators([Validators.required]);
      necessitaPilhaCtrl?.setValidators([Validators.required]);
      mecanismoCtrl?.setValidators([Validators.required]);
    }

    incrementoCtrl?.updateValueAndValidity();
    displayDuploCtrl?.updateValueAndValidity();
    temBuzzerCtrl?.updateValueAndValidity();
    modoTempoCtrl?.updateValueAndValidity();
    temBandeiraCtrl?.updateValueAndValidity();
    necessitaPilhaCtrl?.updateValueAndValidity();
    mecanismoCtrl?.updateValueAndValidity();
  }

  private carregarSelects(): void {
    this.fabricanteService.findAll().subscribe({
      next: (dados) => (this.fabricantes = dados)
    });

    this.relogioService.findModosTempo().subscribe({
      next: (dados) => (this.modosTempo = dados)
    });

    this.relogioService.findMecanismos().subscribe({
      next: (dados) => (this.mecanismos = dados)
    });
  }

  private carregarRelogio(id: number): void {
    this.isLoading = true;
    this.relogioService.findById(id).subscribe({
      next: (r) => {
        const isDigital = !!r.relogioDigital;
        const tipo: TipoRelogio = isDigital ? 'DIGITAL' : 'ANALOGICO';

        this.form.patchValue({
          tipo,
          modelo: r.modelo,
          dimensoes: r.dimensoes,
          fabricanteId: r.fabricante ? r.fabricante.id : null,
          custoProducao: r.custoProducao
        });

        if (isDigital && r.relogioDigital) {
          this.form.patchValue({
            incremento: r.relogioDigital.incremento,
            displayDuplo: r.relogioDigital.displayDuplo,
            temBuzzer: r.relogioDigital.temBuzzer,
            modoTempo: Array.from(r.relogioDigital.modoTempo || [])
          });
        } else if (!isDigital && r.relogioAnalogico) {
          const mecId = typeof r.relogioAnalogico.mecanismo === 'object' && r.relogioAnalogico.mecanismo
            ? r.relogioAnalogico.mecanismo.id
            : (r.relogioAnalogico.mecanismo === 'QUARTZ' || r.relogioAnalogico.mecanismo === 2 ? 2 : 1);

          this.form.patchValue({
            temBandeira: r.relogioAnalogico.temBandeira,
            necessitaPilha: r.relogioAnalogico.necessitaPilha,
            mecanismo: mecId
          });
        }

        this.atualizarValidadoresPorTipo(tipo);
        this.existingImageUrl = r.imagemUrl ?? null;
        this.isLoading = false;
      },
      error: () => {
        this.isLoading = false;
        this.router.navigate(['/admin/relogio']);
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
    const formVal = this.form.getRawValue(); // Usa getRawValue para incluir campo disabled na edição

    let payload: RelogioRequestDTO;

    if (formVal.tipo === 'DIGITAL') {
      payload = {
        tipo: 'DIGITAL',
        modelo: formVal.modelo,
        dimensoes: formVal.dimensoes,
        fabricanteId: Number(formVal.fabricanteId),
        custoProducao: Number(formVal.custoProducao),
        incremento: Number(formVal.incremento),
        displayDuplo: !!formVal.displayDuplo,
        temBuzzer: !!formVal.temBuzzer,
        modoTempo: Array.isArray(formVal.modoTempo) ? formVal.modoTempo : [formVal.modoTempo]
      };
    } else {
      payload = {
        tipo: 'ANALOGICO',
        modelo: formVal.modelo,
        dimensoes: formVal.dimensoes,
        fabricanteId: Number(formVal.fabricanteId),
        custoProducao: Number(formVal.custoProducao),
        temBandeira: !!formVal.temBandeira,
        necessitaPilha: !!formVal.necessitaPilha,
        mecanismo: Number(formVal.mecanismo)
      };
    }

    const save$: Observable<{ imageFailed: boolean; id: number }> = (
      this.isEditMode
        ? this.relogioService.update(this.relogioId!, payload).pipe(map(() => this.relogioId!))
        : this.relogioService.create(payload).pipe(map((criado) => criado.id))
    ).pipe(
      switchMap((id) => {
        if (this.selectedImageFile) {
          return this.relogioService.uploadImagem(id, this.selectedImageFile).pipe(
            map(() => ({ imageFailed: false, id })),
            catchError(() => of({ imageFailed: true, id }))
          );
        }
        if (this.isEditMode && this.removeExistingImage) {
          return this.relogioService.deleteImagem(id).pipe(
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
          this.snackBar.open('Relógio salvo, mas houve falha ao atualizar a imagem.', 'OK', { duration: 5000 });
          this.router.navigate(['/admin/relogio/editar', id]);
          return;
        }
        this.snackBar.open(`Relógio ${this.isEditMode ? 'atualizado' : 'cadastrado'} com sucesso!`, 'OK', { duration: 3500 });
        this.router.navigate(['/admin/relogio']);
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
