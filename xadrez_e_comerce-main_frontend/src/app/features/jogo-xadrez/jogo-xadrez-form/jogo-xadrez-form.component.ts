import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatProgressBarModule } from '@angular/material/progress-bar';

import { JogoXadrez } from '../../../core/models/jogo-xadrez.model';
import { JogoXadrezService } from '../../../core/services/jogo-xadrez.service';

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
    MatButtonModule,
    MatIconModule,
    MatSnackBarModule,
    MatProgressBarModule
  ],
  templateUrl: './jogo-xadrez-form.component.html',
  styleUrls: ['./jogo-xadrez-form.component.css']
})
export class JogoXadrezFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly jogoService = inject(JogoXadrezService);
  private readonly snackBar = inject(MatSnackBar);

  form!: FormGroup;
  jogoId: number | null = null;
  isEditMode = false;
  isLoading = false;
  isSubmitting = false;

  ngOnInit(): void {
    this.initForm();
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
      custoProducao: [null, [Validators.required, Validators.min(0.01)]],
      kitPecaId: [1, [Validators.required, Validators.min(1)]],
      tabuleiroId: [1, [Validators.required, Validators.min(1)]],
      relogioId: [null]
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
          custoProducao: jogo.custoProducao,
          kitPecaId: jogo.kitPecaId ?? 1,
          tabuleiroId: jogo.tabuleiroId ?? 1,
          relogioId: jogo.relogioId ?? null
        });
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Erro ao buscar jogo de xadrez', err);
        this.snackBar.open('Não foi possível carregar os dados do jogo.', 'Fechar', {
          duration: 4000,
          horizontalPosition: 'end',
          verticalPosition: 'top'
        });
        this.router.navigate(['/jogos']);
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
    const jogoData: JogoXadrez = {
      ...this.form.value
    };

    if (this.isEditMode && this.jogoId) {
      this.jogoService.update(this.jogoId, jogoData).subscribe({
        next: () => {
          this.snackBar.open('Jogo de xadrez atualizado com sucesso!', 'Fechar', {
            duration: 3000,
            horizontalPosition: 'end',
            verticalPosition: 'top'
          });
          this.router.navigate(['/jogos']);
        },
        error: (err) => {
          console.error('Erro ao atualizar jogo de xadrez', err);
          this.snackBar.open('Erro ao atualizar jogo de xadrez. Verifique os dados.', 'Fechar', {
            duration: 4000,
            horizontalPosition: 'end',
            verticalPosition: 'top'
          });
          this.isSubmitting = false;
        }
      });
    } else {
      this.jogoService.create(jogoData).subscribe({
        next: () => {
          this.snackBar.open('Jogo de xadrez cadastrado com sucesso!', 'Fechar', {
            duration: 3000,
            horizontalPosition: 'end',
            verticalPosition: 'top'
          });
          this.router.navigate(['/jogos']);
        },
        error: (err) => {
          console.error('Erro ao cadastrar jogo de xadrez', err);
          this.snackBar.open('Erro ao cadastrar jogo de xadrez. Verifique os dados.', 'Fechar', {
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
    this.router.navigate(['/jogos']);
  }
}

