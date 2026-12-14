import {
  Component,
  DestroyRef,
  OnInit,
  ViewChild,
  computed,
  inject,
  signal
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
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
import { Observable, catchError, from, map, of, switchMap } from 'rxjs';

import { JogoXadrezRequestDTO } from '../../../core/models/jogo-xadrez.model';
import { KitPecaResponseDTO } from '../../../core/models/kit-peca.model';
import { TabuleiroResponseDTO } from '../../../core/models/tabuleiro.model';
import { RelogioResponseDTO } from '../../../core/models/relogio.model';
import { TemaResponseDTO } from '../../../core/models/tema.model';
import { JogoXadrezService } from '../../../core/services/jogo-xadrez.service';
import { KitPecaService } from '../../../core/services/kit-peca.service';
import { TabuleiroService } from '../../../core/services/tabuleiro.service';
import { RelogioService } from '../../../core/services/relogio.service';
import { TemaService } from '../../../core/services/tema.service';
import { ProblemDetails } from '../../../core/models/problem-details.model';
import { applyServerValidationErrors } from '../../../shared/utils/form-error.utils';
import { formatKitPecaLabel } from '../../../shared/utils/kit-peca.utils';
import { formatTabuleiroLabel } from '../../../shared/utils/tabuleiro.utils';
import {
  JogoImagePreviewState,
  createDefaultCropState
} from '../../../shared/utils/image-crop.utils';
import { JogoImageEditorComponent } from '../components/jogo-image-editor/jogo-image-editor.component';
import { JogoCardPreviewComponent } from '../components/jogo-card-preview/jogo-card-preview.component';

interface JogoFormSnapshot {
  nome: string;
  preco: number | null;
  descricao: string;
  estoqueDisponivel: number | null;
  kitPecaId: number | null;
  tabuleiroId: number | null;
  relogioId: number | null;
  temaId: number | null;
}

@Component({
  selector: 'app-jogo-xadrez-form',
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
    JogoImageEditorComponent,
    JogoCardPreviewComponent
  ],
  templateUrl: './jogo-xadrez-form.component.html',
  styleUrls: ['./jogo-xadrez-form.component.css']
})
export class JogoXadrezFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly jogoService = inject(JogoXadrezService);
  private readonly kitService = inject(KitPecaService);
  private readonly tabuleiroService = inject(TabuleiroService);
  private readonly relogioService = inject(RelogioService);
  private readonly temaService = inject(TemaService);
  private readonly snackBar = inject(MatSnackBar);

  @ViewChild(JogoImageEditorComponent) imageEditor?: JogoImageEditorComponent;

  form!: FormGroup;
  jogoId: number | null = null;
  isEditMode = false;

  readonly isLoading = signal(false);
  readonly isSubmitting = signal(false);

  readonly kits = signal<KitPecaResponseDTO[]>([]);
  readonly tabuleiros = signal<TabuleiroResponseDTO[]>([]);
  readonly relogios = signal<RelogioResponseDTO[]>([]);
  readonly temas = signal<TemaResponseDTO[]>([]);

  readonly formatKitLabel = formatKitPecaLabel;
  readonly formatTabuleiroLabel = formatTabuleiroLabel;

  readonly existingImageUrl = signal<string | null>(null);
  removeExistingImage = false;

  readonly imagePreviewState = signal<JogoImagePreviewState>({
    imageUrl: null,
    naturalDimensions: null,
    cropState: createDefaultCropState(),
    markedForRemoval: false
  });

  readonly formSnapshot = signal<JogoFormSnapshot>({
    nome: '',
    preco: null,
    descricao: '',
    estoqueDisponivel: null,
    kitPecaId: null,
    tabuleiroId: null,
    relogioId: null,
    temaId: null
  });

  readonly temaSelecionado = computed<TemaResponseDTO | null>(() => {
    const id = this.formSnapshot().temaId;
    if (id === null || id === undefined) {
      return null;
    }
    return this.temas().find((item) => item.id === Number(id)) ?? null;
  });

  readonly tabuleiroSelecionado = computed<TabuleiroResponseDTO | null>(() => {
    const id = this.formSnapshot().tabuleiroId;
    if (id === null || id === undefined) {
      return null;
    }
    return this.tabuleiros().find((item) => item.id === Number(id)) ?? null;
  });

  readonly kitSelecionado = computed<KitPecaResponseDTO | null>(() => {
    const id = this.formSnapshot().kitPecaId;
    if (id === null || id === undefined) {
      return null;
    }
    return this.kits().find((item) => item.id === Number(id)) ?? null;
  });

  readonly relogioSelecionado = computed<RelogioResponseDTO | null>(() => {
    const id = this.formSnapshot().relogioId;
    if (id === null || id === undefined) {
      return null;
    }
    return this.relogios().find((item) => item.id === Number(id)) ?? null;
  });

  ngOnInit(): void {
    this.initForm();
    this.carregarSelects();

    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam) {
      this.jogoId = Number(idParam);
      this.isEditMode = true;
      this.carregarDadosJogo(this.jogoId);
    }
  }

  private initForm(): void {
    this.form = this.fb.group({
      nome: ['', [Validators.required, Validators.maxLength(100)]],
      preco: [null, [Validators.required, Validators.min(0.01)]],
      descricao: ['', [Validators.required, Validators.maxLength(255)]],
      estoqueDisponivel: [null, [Validators.required, Validators.min(1)]],
      kitPecaId: [null, [Validators.required]],
      tabuleiroId: [null, [Validators.required]],
      relogioId: [null],
      temaId: [null]
    });

    this.syncFormSnapshot();
    this.form.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.syncFormSnapshot());
  }

  private syncFormSnapshot(): void {
    const raw = this.form.getRawValue();
    this.formSnapshot.set({
      nome: raw.nome ?? '',
      preco: this.parseNullableNumber(raw.preco),
      descricao: raw.descricao ?? '',
      estoqueDisponivel: this.parseNullableNumber(raw.estoqueDisponivel),
      kitPecaId: this.parseNullableNumber(raw.kitPecaId),
      tabuleiroId: this.parseNullableNumber(raw.tabuleiroId),
      relogioId: this.parseNullableNumber(raw.relogioId),
      temaId: this.parseNullableNumber(raw.temaId)
    });
  }

  private parseNullableNumber(value: unknown): number | null {
    if (value === null || value === undefined || value === '') {
      return null;
    }
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }

  private carregarSelects(): void {
    this.kitService.findAll().subscribe({
      next: (dados) => this.kits.set(dados)
    });

    this.tabuleiroService.findAll().subscribe({
      next: (dados) => this.tabuleiros.set(dados)
    });

    this.relogioService.findAll().subscribe({
      next: (dados) => this.relogios.set(dados)
    });

    this.temaService.findAll().subscribe({
      next: (dados) => this.temas.set(dados)
    });
  }

  private carregarDadosJogo(id: number): void {
    this.isLoading.set(true);
    this.jogoService.findById(id).subscribe({
      next: (jogo) => {
        this.form.patchValue({
          nome: jogo.nome,
          preco: jogo.preco,
          descricao: jogo.descricao,
          estoqueDisponivel: jogo.estoqueDisponivel,
          kitPecaId: jogo.kitPeca ? jogo.kitPeca.id : null,
          tabuleiroId: jogo.tabuleiro ? jogo.tabuleiro.id : null,
          relogioId: jogo.relogio ? jogo.relogio.id : null,
          temaId: jogo.tema ? jogo.tema.id : null
        });
        this.syncFormSnapshot();
        this.existingImageUrl.set(jogo.imagemUrl ?? null);
        this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
        this.router.navigate(['/admin/jogo-xadrez']);
      }
    });
  }

  onImagePreviewChanged(state: JogoImagePreviewState): void {
    this.imagePreviewState.set(state);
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

    this.isSubmitting.set(true);
    const formVal = this.form.value;

    const jogoData: JogoXadrezRequestDTO = {
      nome: formVal.nome,
      preco: Number(formVal.preco),
      descricao: formVal.descricao,
      estoqueDisponivel: Number(formVal.estoqueDisponivel),
      kitPecaId: Number(formVal.kitPecaId),
      tabuleiroId: Number(formVal.tabuleiroId),
      relogioId: formVal.relogioId ? Number(formVal.relogioId) : null,
      temaId: formVal.temaId ? Number(formVal.temaId) : null
    };

    const prepareImage$: Observable<File | null> = this.imageEditor?.needsImageUpload()
      ? from(this.imageEditor.exportCroppedFile())
      : of(null);

    let savedId: number | null = this.jogoId;

    prepareImage$
      .pipe(
        switchMap((croppedFile) => {
          const persistEntity$: Observable<number> = this.isEditMode
            ? this.jogoService.update(this.jogoId!, jogoData).pipe(map(() => this.jogoId!))
            : this.jogoService.create(jogoData).pipe(map((criado) => criado.id));

          return persistEntity$.pipe(
            switchMap((id) => {
              savedId = id;
              if (croppedFile) {
                return this.jogoService.uploadImagem(id, croppedFile).pipe(
                  map(() => ({ imageFailed: false, id })),
                  catchError(() => of({ imageFailed: true, id }))
                );
              }
              if (this.isEditMode && this.removeExistingImage) {
                return this.jogoService.deleteImagem(id).pipe(
                  map(() => ({ imageFailed: false, id })),
                  catchError(() => of({ imageFailed: true, id }))
                );
              }
              return of({ imageFailed: false, id });
            })
          );
        })
      )
      .subscribe({
        next: ({ imageFailed, id }) => {
          this.isSubmitting.set(false);
          if (imageFailed) {
            this.snackBar.open(
              'Jogo salvo, mas houve falha ao atualizar a imagem. Tente enviar novamente.',
              'Fechar',
              {
                duration: 5000,
                horizontalPosition: 'end',
                verticalPosition: 'top'
              }
            );
            this.router.navigate(['/admin/jogo-xadrez/editar', id]);
            return;
          }

          this.snackBar.open(
            `Jogo de xadrez ${this.isEditMode ? 'atualizado' : 'cadastrado'} com sucesso!`,
            'Fechar',
            {
              duration: 3500,
              horizontalPosition: 'end',
              verticalPosition: 'top'
            }
          );
          this.router.navigate(['/admin/jogo-xadrez']);
        },
        error: (err: unknown) => {
          this.isSubmitting.set(false);
          const httpErr = err as { status?: number; error?: ProblemDetails | null; message?: string };
          if (httpErr?.status === 422) {
            applyServerValidationErrors(this.form, httpErr.error);
          } else if (httpErr?.status === undefined && httpErr?.message) {
            this.snackBar.open(httpErr.message, 'Fechar', {
              duration: 4500,
              horizontalPosition: 'end',
              verticalPosition: 'top'
            });
          } else if (!this.isEditMode && savedId) {
            this.router.navigate(['/admin/jogo-xadrez/editar', savedId]);
          }
        }
      });
  }
}
