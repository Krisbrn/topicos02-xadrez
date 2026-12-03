import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatDividerModule } from '@angular/material/divider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatDialog } from '@angular/material/dialog';
import { Observable, finalize, switchMap } from 'rxjs';

import { AuthService } from '../../core/services/auth.service';
import { CarrinhoService } from '../../core/services/carrinho.service';
import { CepService } from '../../core/services/cep.service';
import { ListaDesejosService } from '../../core/services/lista-desejos.service';
import { LoadingService } from '../../core/services/loading.service';
import { MeService } from '../../core/services/me.service';
import { EnderecoDTO, EnderecoRequestDTO, MePerfilDTO } from '../../core/models/checkout.model';
import { CartButtonComponent } from '../../shared/components/cart-button/cart-button.component';
import {
  ConfirmDialogComponent,
  ConfirmDialogData
} from '../../shared/components/confirm-dialog/confirm-dialog.component';
import { MaskDirective } from '../../shared/directives/mask.directive';
import { cpfValidator } from '../../shared/validators/cpf.validator';
import { applyServerValidationErrors } from '../../shared/utils/form-error.utils';

@Component({
  selector: 'app-minha-conta',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterModule,
    MatToolbarModule,
    MatButtonModule,
    MatIconModule,
    MatCardModule,
    MatDividerModule,
    MatFormFieldModule,
    MatInputModule,
    MatMenuModule,
    MatProgressBarModule,
    MatProgressSpinnerModule,
    CartButtonComponent,
    MaskDirective
  ],
  templateUrl: './minha-conta.component.html',
  styleUrls: ['./minha-conta.component.css']
})
export class MinhaContaComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly snackBar = inject(MatSnackBar);
  private readonly dialog = inject(MatDialog);
  private readonly meService = inject(MeService);
  private readonly cepService = inject(CepService);
  readonly authService = inject(AuthService);
  readonly carrinhoService = inject(CarrinhoService);
  readonly listaDesejosService = inject(ListaDesejosService);
  readonly loadingService = inject(LoadingService);

  readonly carregando = signal<boolean>(true);
  readonly erroCarregamento = signal<string | null>(null);
  readonly salvandoPerfil = signal<boolean>(false);
  readonly salvandoEndereco = signal<boolean>(false);
  readonly buscandoCep = signal<boolean>(false);
  readonly removendoEnderecoId = signal<number | null>(null);

  readonly perfil = signal<MePerfilDTO | null>(null);
  readonly enderecos = signal<EnderecoDTO[]>([]);
  readonly exibindoFormEndereco = signal<boolean>(false);
  readonly editandoEnderecoId = signal<number | null>(null);

  readonly perfilForm = this.fb.nonNullable.group({
    nome: ['', [Validators.required, Validators.maxLength(120)]],
    cpf: ['', [Validators.required, cpfValidator()]],
    telefone: ['', [Validators.required, Validators.pattern(/^\(?\d{2}\)?\s?\d{4,5}-?\d{4}$/)]]
  });

  readonly enderecoForm = this.fb.nonNullable.group({
    cep: ['', [Validators.required, Validators.pattern(/^\d{5}-?\d{3}$/)]],
    rua: ['', [Validators.required, Validators.maxLength(150)]],
    numero: ['', [Validators.required, Validators.maxLength(20)]],
    complemento: ['', [Validators.maxLength(100)]],
    bairro: ['', [Validators.required, Validators.maxLength(80)]],
    cidade: ['', [Validators.required, Validators.maxLength(80)]],
    estado: ['', [Validators.required, Validators.maxLength(80)]]
  });

  readonly dadosPessoaisPreenchidos = computed(() => {
    const p = this.perfil();
    return Boolean(p?.nome?.trim() && p?.cpf?.trim() && p?.telefone?.trim());
  });

  readonly cadastroPronto = computed(() => {
    const p = this.perfil();
    return Boolean(p?.cadastroCompleto && this.enderecos().length > 0);
  });

  ngOnInit(): void {
    this.carregarDados();
  }

  carregarDados(): void {
    this.carregando.set(true);
    this.erroCarregamento.set(null);

    this.meService
      .obterMeuPerfil()
      .pipe(
        switchMap((perfil) => {
          this.perfil.set(perfil);
          this.perfilForm.patchValue({
            nome: perfil.nome || '',
            cpf: perfil.cpf || '',
            telefone: perfil.telefone || ''
          });
          return this.meService.listarMeusEnderecos();
        }),
        finalize(() => this.carregando.set(false))
      )
      .subscribe({
        next: (enderecos) => {
          this.enderecos.set(enderecos ?? []);
        },
        error: () => {
          this.erroCarregamento.set(
            'Não foi possível carregar os dados da sua conta. Tente novamente em instantes.'
          );
        }
      });
  }

  salvarPerfil(): void {
    if (this.perfilForm.invalid) {
      this.perfilForm.markAllAsTouched();
      return;
    }

    this.salvandoPerfil.set(true);
    const val = this.perfilForm.getRawValue();

    this.meService
      .atualizarMeuPerfil({
        nome: val.nome.trim(),
        cpf: val.cpf.trim(),
        telefone: val.telefone.trim()
      })
      .pipe(finalize(() => this.salvandoPerfil.set(false)))
      .subscribe({
        next: () => {
          this.snackBar.open('Dados pessoais atualizados com sucesso!', 'Fechar', {
            duration: 3000,
            horizontalPosition: 'end',
            verticalPosition: 'top'
          });
          this.recarregarPerfil();
        },
        error: (err) => {
          if (err?.status === 422 || err?.status === 409) {
            applyServerValidationErrors(this.perfilForm, err.error);
          }
        }
      });
  }

  abrirNovoEndereco(): void {
    this.editandoEnderecoId.set(null);
    this.enderecoForm.reset({
      cep: '',
      rua: '',
      numero: '',
      complemento: '',
      bairro: '',
      cidade: '',
      estado: ''
    });
    this.exibindoFormEndereco.set(true);
  }

  editarEndereco(endereco: EnderecoDTO): void {
    this.editandoEnderecoId.set(endereco.id);
    this.enderecoForm.patchValue({
      cep: endereco.cep || '',
      rua: endereco.rua || '',
      numero: endereco.numero || '',
      complemento: endereco.complemento || '',
      bairro: endereco.bairro || '',
      cidade: endereco.cidade || '',
      estado: endereco.estado || ''
    });
    this.exibindoFormEndereco.set(true);
  }

  cancelarFormEndereco(): void {
    this.exibindoFormEndereco.set(false);
    this.editandoEnderecoId.set(null);
    this.enderecoForm.reset();
  }

  buscarCep(): void {
    const limpo = this.enderecoForm.controls.cep.value.replace(/\D/g, '');
    if (limpo.length !== 8) {
      return;
    }

    this.buscandoCep.set(true);
    this.cepService
      .buscarCep(limpo)
      .pipe(finalize(() => this.buscandoCep.set(false)))
      .subscribe((res) => {
        if (!res) {
          this.snackBar.open('CEP não encontrado. Preencha os campos manualmente.', 'Fechar', {
            duration: 3000,
            horizontalPosition: 'end',
            verticalPosition: 'top'
          });
          return;
        }
        this.enderecoForm.patchValue({
          rua: res.logradouro || this.enderecoForm.controls.rua.value,
          bairro: res.bairro || this.enderecoForm.controls.bairro.value,
          cidade: res.localidade || this.enderecoForm.controls.cidade.value,
          estado: res.uf || this.enderecoForm.controls.estado.value
        });
      });
  }

  salvarEndereco(): void {
    if (this.enderecoForm.invalid) {
      this.enderecoForm.markAllAsTouched();
      return;
    }

    const val = this.enderecoForm.getRawValue();
    const payload: EnderecoRequestDTO = {
      cep: val.cep.trim(),
      rua: val.rua.trim(),
      numero: val.numero.trim(),
      complemento: val.complemento.trim() || null,
      bairro: val.bairro.trim(),
      cidade: val.cidade.trim(),
      estado: val.estado.trim()
    };

    const editingId = this.editandoEnderecoId();
    this.salvandoEndereco.set(true);

    const request$: Observable<unknown> =
      editingId !== null
        ? this.meService.atualizarEndereco(editingId, payload)
        : this.meService.criarEndereco(payload);

    request$.pipe(finalize(() => this.salvandoEndereco.set(false))).subscribe({
      next: () => {
        this.snackBar.open(
          editingId !== null
            ? 'Endereço atualizado com sucesso!'
            : 'Endereço cadastrado com sucesso!',
          'Fechar',
          {
            duration: 3000,
            horizontalPosition: 'end',
            verticalPosition: 'top'
          }
        );
        this.cancelarFormEndereco();
        this.recarregarEnderecosEPerfil();
      },
      error: (err: HttpErrorResponse) => {
        if (err?.status === 422 || err?.status === 409) {
          applyServerValidationErrors(this.enderecoForm, err.error);
        }
      }
    });
  }

  confirmarExclusaoEndereco(endereco: EnderecoDTO): void {
    const dialogData: ConfirmDialogData = {
      titulo: 'Excluir endereço',
      mensagem: `Deseja remover o endereço ${endereco.rua}, ${endereco.numero} (${endereco.cidade}/${endereco.estado})?`,
      botaoConfirmar: 'Excluir',
      botaoCancelar: 'Cancelar',
      cor: 'warn',
      icone: 'delete_outline',
      iconeTitulo: 'location_off'
    };

    this.dialog
      .open(ConfirmDialogComponent, { data: dialogData, width: '420px' })
      .afterClosed()
      .subscribe((confirmado) => {
        if (!confirmado) {
          return;
        }
        this.excluirEndereco(endereco.id);
      });
  }

  private excluirEndereco(id: number): void {
    this.removendoEnderecoId.set(id);
    this.meService
      .removerEndereco(id)
      .pipe(finalize(() => this.removendoEnderecoId.set(null)))
      .subscribe({
        next: () => {
          this.snackBar.open('Endereço removido com sucesso.', 'Fechar', {
            duration: 2500,
            horizontalPosition: 'end',
            verticalPosition: 'top'
          });
          if (this.editandoEnderecoId() === id) {
            this.cancelarFormEndereco();
          }
          this.recarregarEnderecosEPerfil();
        }
      });
  }

  private recarregarPerfil(): void {
    this.meService.obterMeuPerfil().subscribe({
      next: (perfil) => {
        this.perfil.set(perfil);
      }
    });
  }

  private recarregarEnderecosEPerfil(): void {
    this.meService
      .listarMeusEnderecos()
      .pipe(
        switchMap((enderecos) => {
          this.enderecos.set(enderecos ?? []);
          return this.meService.obterMeuPerfil();
        })
      )
      .subscribe({
        next: (perfil) => {
          this.perfil.set(perfil);
        }
      });
  }

  logout(): void {
    this.authService.logout();
  }
}
