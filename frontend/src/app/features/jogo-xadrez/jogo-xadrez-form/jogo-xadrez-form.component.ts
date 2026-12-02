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
import { ImageUploadComponent } from '../../../shared/components/image-upload/image-upload.component';
import { applyServerValidationErrors } from '../../../shared/utils/form-error.utils';
import { formatKitPecaLabel } from '../../../shared/utils/kit-peca.utils';
import { formatTabuleiroLabel } from '../../../shared/utils/tabuleiro.utils';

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
    ImageUploadComponent
  ],
  templateUrl: './jogo-xadrez-form.component.html',
  styleUrls: ['./jogo-xadrez-form.component.css']
})
export class JogoXadrezFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly jogoService = inject(JogoXadrezService);
  private readonly kitService = inject(KitPecaService);
  private readonly tabuleiroService = inject(TabuleiroService);
  private readonly relogioService = inject(RelogioService);
  private readonly temaService = inject(TemaService);
  private readonly snackBar = inject(MatSnackBar);

  form!: FormGroup;
  jogoId: number | null = null;
  isEditMode = false;
  isLoading = false;
  isSubmitting = false;

  kits: KitPecaResponseDTO[] = [];
  tabuleiros: TabuleiroResponseDTO[] = [];
  relogios: RelogioResponseDTO[] = [];
  temas: TemaResponseDTO[] = [];

  readonly formatKitLabel = formatKitPecaLabel;
  readonly formatTabuleiroLabel = formatTabuleiroLabel;

  existingImageUrl: string | null = null;
  selectedImageFile: File | null = null;
  removeExistingImage = false;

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
  }

  private carregarSelects(): void {
    this.kitService.findAll().subscribe({
      next: (dados) => (this.kits = dados)
    });

    this.tabuleiroService.findAll().subscribe({
      next: (dados) => (this.tabuleiros = dados)
    });

    this.relogioService.findAll().subscribe({
      next: (dados) => (this.relogios = dados)
    });

    this.temaService.findAll().subscribe({
      next: (dados) => (this.temas = dados)
    });
  }

  private carregarDadosJogo(id: number): void {
    this.isLoading = true;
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
        this.existingImageUrl = jogo.imagemUrl ?? null;
        this.isLoading = false;
      },
      error: () => {
        this.isLoading = false;
        this.router.navigate(['/admin/jogo-xadrez']);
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
      this.snackBar.open('Por favor, preencha todos os campos obrigatórios corretamente.', 'Fechar', {
        duration: 3500,
        horizontalPosition: 'end',
        verticalPosition: 'top'
      });
      return;
    }

    this.isSubmitting = true;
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

    let savedId: number | null = this.jogoId;

    const save$: Observable<{ imageFailed: boolean; id: number }> = (
      this.isEditMode
        ? this.jogoService.update(this.jogoId!, jogoData).pipe(map(() => this.jogoId!))
        : this.jogoService.create(jogoData).pipe(map((criado) => criado.id))
    ).pipe(
      switchMap((id) => {
        savedId = id;
        if (this.selectedImageFile) {
          return this.jogoService.uploadImagem(id, this.selectedImageFile).pipe(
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

    save$.subscribe({
      next: ({ imageFailed, id }) => {
        this.isSubmitting = false;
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
      error: (err: any) => {
        this.isSubmitting = false;
        if (err.status === 422) {
          applyServerValidationErrors(this.form, err.error);
        } else if (!this.isEditMode && savedId) {
          this.router.navigate(['/admin/jogo-xadrez/editar', savedId]);
        }
      }
    });
  }
}
