import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatDividerModule } from '@angular/material/divider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatRadioModule } from '@angular/material/radio';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { finalize, forkJoin, of, switchMap } from 'rxjs';

import { AuthService } from '../../core/services/auth.service';
import { MeService } from '../../core/services/me.service';
import { CheckoutService } from '../../core/services/checkout.service';
import { CepService } from '../../core/services/cep.service';
import { LoadingService } from '../../core/services/loading.service';
import {
  CheckoutPreviewDTO,
  CheckoutRequestDTO,
  EnderecoDTO,
  MePerfilDTO,
  PagamentoPayload
} from '../../core/models/checkout.model';
import { cpfValidator } from '../../shared/validators/cpf.validator';
import { MaskDirective } from '../../shared/directives/mask.directive';
import { applyServerValidationErrors } from '../../shared/utils/form-error.utils';

export type MetodoPagamento = 'PIX' | 'BOLETO' | 'CARTAO_CREDITO' | 'CARTAO_DEBITO';

@Component({
  selector: 'app-checkout',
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
    MatSelectModule,
    MatRadioModule,
    MatProgressBarModule,
    MatProgressSpinnerModule,
    MaskDirective
  ],
  templateUrl: './checkout.component.html',
  styleUrls: ['./checkout.component.css']
})
export class CheckoutComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);
  private readonly meService = inject(MeService);
  private readonly checkoutService = inject(CheckoutService);
  private readonly cepService = inject(CepService);
  readonly authService = inject(AuthService);
  readonly loadingService = inject(LoadingService);

  private readonly priceFormatter = new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  });

  readonly carregando = signal<boolean>(true);
  readonly erroCarregamento = signal<string | null>(null);
  readonly salvandoPerfil = signal<boolean>(false);
  readonly salvandoEndereco = signal<boolean>(false);
  readonly buscandoCep = signal<boolean>(false);
  readonly aplicandoCupom = signal<boolean>(false);
  readonly finalizando = signal<boolean>(false);

  readonly perfil = signal<MePerfilDTO | null>(null);
  readonly enderecos = signal<EnderecoDTO[]>([]);
  readonly preview = signal<CheckoutPreviewDTO | null>(null);

  readonly editandoPerfil = signal<boolean>(false);
  readonly exibindoFormEndereco = signal<boolean>(false);
  readonly enderecoSelecionadoId = signal<number | null>(null);
  readonly metodoPagamento = signal<MetodoPagamento>('PIX');

  readonly cupomInput = signal<string>('');
  readonly cupomAplicadoCodigo = signal<string | null>(null);
  readonly cupomErro = signal<string | null>(null);

  readonly bandeiras = ['VISA', 'MASTERCARD', 'ELO', 'AMEX', 'HIPERCARD'];
  readonly parcelasOpcoes = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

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

  readonly cartaoCreditoForm = this.fb.nonNullable.group({
    bandeira: ['VISA', [Validators.required]],
    parcelas: [1, [Validators.required, Validators.min(1)]],
    nomeTitular: ['', [Validators.required, Validators.maxLength(100)]],
    numeroCartao: ['', [Validators.required, Validators.pattern(/^[\d\s]{13,23}$/)]],
    cvv: ['', [Validators.required, Validators.pattern(/^\d{3,4}$/)]]
  });

  readonly cartaoDebitoForm = this.fb.nonNullable.group({
    banco: ['', [Validators.required, Validators.maxLength(80)]],
    nomeTitular: ['', [Validators.required, Validators.maxLength(100)]],
    numeroCartao: ['', [Validators.required, Validators.pattern(/^[\d\s]{13,23}$/)]],
    cvv: ['', [Validators.required, Validators.pattern(/^\d{3,4}$/)]]
  });

  readonly dadosPessoaisPreenchidos = computed(() => {
    const p = this.perfil();
    return Boolean(p?.nome?.trim() && p?.cpf?.trim() && p?.telefone?.trim());
  });

  readonly carrinhoVazio = computed(() => {
    const p = this.preview();
    return !p || !p.carrinho || p.carrinho.itens.length === 0;
  });

  readonly temIndisponiveis = computed(() => Boolean(this.preview()?.carrinho?.temIndisponiveis));

  readonly podeFinalizar = computed(() => {
    if (this.finalizando() || this.carrinhoVazio() || this.temIndisponiveis()) {
      return false;
    }
    if (!this.dadosPessoaisPreenchidos() || !this.enderecoSelecionadoId()) {
      return false;
    }
    return true;
  });

  ngOnInit(): void {
    this.carregarDados();
  }

  carregarDados(): void {
    this.carregando.set(true);
    this.erroCarregamento.set(null);

    // Garante que GET /me sincronize/crie o usuário local primeiro antes de consultar
    // endereços e preview em paralelo, evitando race condition no primeiro acesso.
    this.meService
      .obterMeuPerfil()
      .pipe(
        switchMap((perfil) =>
          forkJoin({
            perfil: of(perfil),
            enderecos: this.meService.listarMeusEnderecos(),
            preview: this.checkoutService.preview(this.cupomAplicadoCodigo())
          })
        ),
        finalize(() => this.carregando.set(false))
      )
      .subscribe({
        next: ({ perfil, enderecos, preview }) => {
          this.perfil.set(perfil);
          this.enderecos.set(enderecos ?? []);
          this.preview.set(preview);

          this.perfilForm.patchValue({
            nome: perfil.nome || '',
            cpf: perfil.cpf || '',
            telefone: perfil.telefone || ''
          });
          this.editandoPerfil.set(!this.dadosPessoaisPreenchidos());

          if (enderecos && enderecos.length > 0) {
            const atual = this.enderecoSelecionadoId();
            const existe = enderecos.some((e) => e.id === atual);
            if (!existe) {
              this.enderecoSelecionadoId.set(enderecos[0].id);
            }
            this.exibindoFormEndereco.set(false);
          } else {
            this.enderecoSelecionadoId.set(null);
            this.exibindoFormEndereco.set(true);
          }
        },
        error: () => {
          this.erroCarregamento.set(
            'Não foi possível carregar os dados do checkout. Verifique sua conexão e tente novamente.'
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
          this.snackBar.open('Dados pessoais salvos com sucesso!', 'Fechar', { duration: 2500 });
          this.editandoPerfil.set(false);
          this.recarregarPerfilEPreview();
        },
        error: (err) => {
          if (err?.status === 422 || err?.status === 409) {
            applyServerValidationErrors(this.perfilForm, err.error);
          }
        }
      });
  }

  buscarCep(): void {
    const cep = this.enderecoForm.controls.cep.value;
    const limpo = cep.replace(/\D/g, '');
    if (limpo.length !== 8) {
      return;
    }

    this.buscandoCep.set(true);
    this.cepService
      .buscarCep(limpo)
      .pipe(finalize(() => this.buscandoCep.set(false)))
      .subscribe((res) => {
        if (!res) {
          this.snackBar.open('CEP não encontrado. Preencha o endereço manualmente.', 'Fechar', {
            duration: 3000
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

    this.salvandoEndereco.set(true);
    const val = this.enderecoForm.getRawValue();

    this.meService
      .criarEndereco({
        cep: val.cep.trim(),
        rua: val.rua.trim(),
        numero: val.numero.trim(),
        complemento: val.complemento.trim() || null,
        bairro: val.bairro.trim(),
        cidade: val.cidade.trim(),
        estado: val.estado.trim()
      })
      .pipe(finalize(() => this.salvandoEndereco.set(false)))
      .subscribe({
        next: (novo) => {
          this.enderecos.update((lista) => [...lista, novo]);
          this.enderecoSelecionadoId.set(novo.id);
          this.enderecoForm.reset();
          this.exibindoFormEndereco.set(false);
          this.snackBar.open('Endereço cadastrado e selecionado!', 'Fechar', { duration: 2500 });
          this.recarregarPerfilEPreview();
        },
        error: (err) => {
          if (err?.status === 422 || err?.status === 409) {
            applyServerValidationErrors(this.enderecoForm, err.error);
          }
        }
      });
  }

  aplicarCupom(): void {
    const codigo = this.cupomInput().trim();
    if (!codigo) {
      return;
    }

    this.aplicandoCupom.set(true);
    this.cupomErro.set(null);

    this.checkoutService
      .preview(codigo)
      .pipe(finalize(() => this.aplicandoCupom.set(false)))
      .subscribe({
        next: (preview) => {
          this.preview.set(preview);
          this.cupomAplicadoCodigo.set(preview.cupomCodigo || codigo);
          this.cupomInput.set('');
          this.snackBar.open(`Cupom "${preview.cupomCodigo}" aplicado!`, 'Fechar', {
            duration: 3000
          });
        },
        error: (err) => {
          const msg = err?.error?.detail || 'Cupom inválido ou expirado.';
          this.cupomErro.set(msg);
        }
      });
  }

  removerCupom(): void {
    this.aplicandoCupom.set(true);
    this.cupomErro.set(null);

    this.checkoutService
      .preview(null)
      .pipe(finalize(() => this.aplicandoCupom.set(false)))
      .subscribe({
        next: (preview) => {
          this.preview.set(preview);
          this.cupomAplicadoCodigo.set(null);
        }
      });
  }

  selecionarMetodo(metodo: MetodoPagamento): void {
    this.metodoPagamento.set(metodo);
  }

  confirmarPedido(): void {
    if (!this.podeFinalizar()) {
      return;
    }

    const pagamento = this.montarPayloadPagamento();
    if (!pagamento) {
      return;
    }

    const enderecoId = this.enderecoSelecionadoId()!;
    const request: CheckoutRequestDTO = {
      enderecoId,
      cupomCodigo: this.cupomAplicadoCodigo(),
      pagamento
    };

    this.finalizando.set(true);
    this.checkoutService
      .finalizar(request)
      .pipe(finalize(() => this.finalizando.set(false)))
      .subscribe({
        next: (res) => {
          this.snackBar.open(`Pedido #${res.pedido.id} realizado com sucesso!`, 'Fechar', {
            duration: 4000
          });
          this.router.navigate(['/meus-pedidos', res.pedido.id], {
            queryParams: { confirmado: 'true' }
          });
        }
      });
  }

  formatPrice(value: number | null | undefined): string {
    return this.priceFormatter.format(value ?? 0);
  }

  valorParcela(parcelas: number): string {
    const total = this.preview()?.valorTotal ?? 0;
    return this.formatPrice(total / Math.max(parcelas, 1));
  }

  private montarPayloadPagamento(): PagamentoPayload | null {
    const metodo = this.metodoPagamento();

    if (metodo === 'PIX') {
      return { tipo: 'PIX' };
    }

    if (metodo === 'BOLETO') {
      return { tipo: 'BOLETO' };
    }

    if (metodo === 'CARTAO_CREDITO') {
      if (this.cartaoCreditoForm.invalid) {
        this.cartaoCreditoForm.markAllAsTouched();
        return null;
      }
      const v = this.cartaoCreditoForm.getRawValue();
      const numeroLimpo = v.numeroCartao.replace(/\D/g, '');
      if (numeroLimpo.length < 13 || numeroLimpo.length > 19) {
        this.cartaoCreditoForm.controls.numeroCartao.setErrors({ pattern: true });
        return null;
      }
      return {
        tipo: 'CARTAO_CREDITO',
        bandeira: v.bandeira,
        parcelas: Number(v.parcelas),
        nomeTitular: v.nomeTitular.trim(),
        numeroCartao: numeroLimpo,
        cvv: v.cvv.trim()
      };
    }

    if (this.cartaoDebitoForm.invalid) {
      this.cartaoDebitoForm.markAllAsTouched();
      return null;
    }
    const d = this.cartaoDebitoForm.getRawValue();
    const numeroLimpo = d.numeroCartao.replace(/\D/g, '');
    if (numeroLimpo.length < 13 || numeroLimpo.length > 19) {
      this.cartaoDebitoForm.controls.numeroCartao.setErrors({ pattern: true });
      return null;
    }
    return {
      tipo: 'CARTAO_DEBITO',
      banco: d.banco.trim(),
      nomeTitular: d.nomeTitular.trim(),
      numeroCartao: numeroLimpo,
      cvv: d.cvv.trim()
    };
  }

  private recarregarPerfilEPreview(): void {
    forkJoin({
      perfil: this.meService.obterMeuPerfil(),
      preview: this.checkoutService.preview(this.cupomAplicadoCodigo())
    }).subscribe({
      next: ({ perfil, preview }) => {
        this.perfil.set(perfil);
        this.preview.set(preview);
      }
    });
  }
}
