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
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { Cliente } from '../../../core/models/cliente.model';
import { ClienteService } from '../../../core/services/cliente.service';
import { CepService } from '../../../core/services/cep.service';
import { cpfValidator } from '../../../shared/validators/cpf.validator';

@Component({
  selector: 'app-cliente-form',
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
    MatProgressBarModule,
    MatProgressSpinnerModule
  ],
  templateUrl: './cliente-form.component.html',
  styleUrls: ['./cliente-form.component.css']
})
export class ClienteFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly clienteService = inject(ClienteService);
  private readonly cepService = inject(CepService);
  private readonly snackBar = inject(MatSnackBar);

  form!: FormGroup;
  clienteId: number | null = null;
  isEditMode = false;
  isLoading = false;
  isSearchingCep = false;
  isSubmitting = false;

  ngOnInit(): void {
    this.initForm();
    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam) {
      this.clienteId = Number(idParam);
      this.isEditMode = true;
      this.carregarDadosCliente(this.clienteId);
    }
  }

  private initForm(): void {
    this.form = this.fb.group({
      nome: ['', [Validators.required, Validators.maxLength(120)]],
      cpf: ['', [Validators.required, cpfValidator()]],
      email: ['', [Validators.required, Validators.email, Validators.maxLength(80)]],
      telefone: ['', [Validators.required, Validators.pattern(/^\(?\d{2}\)?\s?\d{4,5}-?\d{4}$/)]],
      endereco: this.fb.group({
        cep: ['', [Validators.required, Validators.pattern(/^\d{5}-?\d{3}$|^\d{8}$/)]],
        rua: ['', [Validators.required, Validators.maxLength(150)]],
        numero: ['', [Validators.required, Validators.maxLength(20)]],
        complemento: ['', [Validators.maxLength(100)]],
        bairro: ['', [Validators.required, Validators.maxLength(80)]],
        cidade: ['', [Validators.required, Validators.maxLength(80)]],
        estado: ['', [Validators.required, Validators.maxLength(80)]]
      })
    });
  }

  private carregarDadosCliente(id: number): void {
    this.isLoading = true;
    this.clienteService.findById(id).subscribe({
      next: (cliente) => {
        this.form.patchValue({
          nome: cliente.nome,
          cpf: cliente.cpf,
          email: cliente.email,
          telefone: cliente.telefone,
          endereco: {
            cep: cliente.endereco?.cep || '',
            rua: cliente.endereco?.rua || '',
            numero: cliente.endereco?.numero || '',
            complemento: cliente.endereco?.complemento || '',
            bairro: cliente.endereco?.bairro || '',
            cidade: cliente.endereco?.cidade || '',
            estado: cliente.endereco?.estado || ''
          }
        });
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Erro ao buscar cliente', err);
        this.snackBar.open('Não foi possível carregar os dados do cliente.', 'Fechar', {
          duration: 4000,
          horizontalPosition: 'end',
          verticalPosition: 'top'
        });
        this.router.navigate(['/clientes']);
      }
    });
  }

  consultarCep(): void {
    const cepControl = this.form.get('endereco.cep');
    if (!cepControl || !cepControl.value) {
      return;
    }

    const cep = cepControl.value.replace(/\D/g, '');
    if (cep.length !== 8) {
      return;
    }

    this.isSearchingCep = true;
    this.cepService.buscarCep(cep).subscribe({
      next: (dados) => {
        this.isSearchingCep = false;
        if (!dados) {
          this.snackBar.open('CEP não encontrado no ViaCEP. Preencha os campos manualmente.', 'Entendi', {
            duration: 4500,
            horizontalPosition: 'end',
            verticalPosition: 'top'
          });
          return;
        }

        const enderecoGroup = this.form.get('endereco') as FormGroup;
        enderecoGroup.patchValue({
          rua: dados.logradouro || enderecoGroup.get('rua')?.value,
          bairro: dados.bairro || enderecoGroup.get('bairro')?.value,
          cidade: dados.localidade || enderecoGroup.get('cidade')?.value,
          estado: dados.uf || enderecoGroup.get('estado')?.value,
          complemento: dados.complemento || enderecoGroup.get('complemento')?.value
        });

        this.snackBar.open('Endereço preenchido com sucesso pelo ViaCEP!', 'Fechar', {
          duration: 3000,
          horizontalPosition: 'end',
          verticalPosition: 'top'
        });

        // Foca no campo número após o preenchimento
        const numeroInput = document.getElementById('inputNumero');
        if (numeroInput) {
          numeroInput.focus();
        }
      },
      error: (err) => {
        console.error('Erro na consulta do CEP', err);
        this.isSearchingCep = false;
        this.snackBar.open('Falha ao consultar o CEP. Preencha manualmente.', 'Fechar', {
          duration: 4000,
          horizontalPosition: 'end',
          verticalPosition: 'top'
        });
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
    const clienteData: Cliente = {
      ...this.form.value
    };

    if (this.isEditMode && this.clienteId) {
      this.clienteService.update(this.clienteId, clienteData).subscribe({
        next: () => {
          this.snackBar.open('Cliente atualizado com sucesso!', 'Fechar', {
            duration: 3000,
            horizontalPosition: 'end',
            verticalPosition: 'top'
          });
          this.router.navigate(['/clientes']);
        },
        error: (err) => {
          console.error('Erro ao atualizar cliente', err);
          const msg = err.error?.detail || err.error?.message || 'Erro ao atualizar cliente. Verifique os dados.';
          this.snackBar.open(msg, 'Fechar', {
            duration: 4000,
            horizontalPosition: 'end',
            verticalPosition: 'top'
          });
          this.isSubmitting = false;
        }
      });
    } else {
      this.clienteService.create(clienteData).subscribe({
        next: () => {
          this.snackBar.open('Cliente cadastrado com sucesso!', 'Fechar', {
            duration: 3000,
            horizontalPosition: 'end',
            verticalPosition: 'top'
          });
          this.router.navigate(['/clientes']);
        },
        error: (err) => {
          console.error('Erro ao cadastrar cliente', err);
          const msg = err.error?.detail || err.error?.message || 'Erro ao cadastrar cliente. Verifique se o CPF já está em uso.';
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
    this.router.navigate(['/clientes']);
  }
}
