import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { of } from 'rxjs';
import { vi } from 'vitest';

import { MinhaContaComponent } from './minha-conta.component';
import { MeService } from '../../core/services/me.service';
import { CepService } from '../../core/services/cep.service';
import { AuthService } from '../../core/services/auth.service';
import { EnderecoDTO, MePerfilDTO } from '../../core/models/checkout.model';

const MOCK_PERFIL: MePerfilDTO = {
  id: 1,
  email: 'cliente@xadrez.com',
  nome: 'Samuel Araújo',
  cpf: '52998224725',
  telefone: '(63) 99999-8888',
  cadastroCompleto: true,
  enderecos: []
};

const MOCK_ENDERECO: EnderecoDTO = {
  id: 10,
  rua: 'Quadra 108 Sul',
  numero: '15',
  complemento: 'Bloco A',
  cep: '77020-108',
  bairro: 'Plano Diretor Sul',
  cidade: 'Palmas',
  estado: 'TO'
};

describe('MinhaContaComponent', () => {
  let fixture: ComponentFixture<MinhaContaComponent>;
  let component: MinhaContaComponent;
  let meServiceMock: {
    obterMeuPerfil: ReturnType<typeof vi.fn>;
    atualizarMeuPerfil: ReturnType<typeof vi.fn>;
    listarMeusEnderecos: ReturnType<typeof vi.fn>;
    criarEndereco: ReturnType<typeof vi.fn>;
    atualizarEndereco: ReturnType<typeof vi.fn>;
    removerEndereco: ReturnType<typeof vi.fn>;
  };
  let cepServiceMock: { buscarCep: ReturnType<typeof vi.fn> };
  let dialogOpenSpy: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    meServiceMock = {
      obterMeuPerfil: vi.fn().mockReturnValue(of(MOCK_PERFIL)),
      atualizarMeuPerfil: vi.fn().mockReturnValue(of(void 0)),
      listarMeusEnderecos: vi.fn().mockReturnValue(of([MOCK_ENDERECO])),
      criarEndereco: vi.fn().mockReturnValue(of(MOCK_ENDERECO)),
      atualizarEndereco: vi.fn().mockReturnValue(of(void 0)),
      removerEndereco: vi.fn().mockReturnValue(of(void 0))
    };
    cepServiceMock = {
      buscarCep: vi.fn().mockReturnValue(
        of({
          logradouro: 'Avenida JK',
          bairro: 'Centro',
          localidade: 'Palmas',
          uf: 'TO'
        })
      )
    };
    dialogOpenSpy = vi.fn().mockReturnValue({ afterClosed: () => of(true) });

    await TestBed.configureTestingModule({
      imports: [MinhaContaComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideAnimationsAsync(),
        AuthService,
        { provide: MeService, useValue: meServiceMock },
        { provide: CepService, useValue: cepServiceMock },
        { provide: MatSnackBar, useValue: { open: vi.fn() } }
      ]
    })
      .overrideProvider(MatDialog, { useValue: { open: dialogOpenSpy } })
      .compileComponents();

    const authService = TestBed.inject(AuthService);
    authService.authenticatedSignal.set(true);
    authService.currentUserSignal.set({
      username: 'cliente',
      nome: 'Samuel Araújo',
      email: 'cliente@xadrez.com',
      roles: ['CLIENTE']
    });

    fixture = TestBed.createComponent(MinhaContaComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('deve carregar dados pessoais e endereços do cliente', () => {
    expect(meServiceMock.obterMeuPerfil).toHaveBeenCalledTimes(1);
    expect(meServiceMock.listarMeusEnderecos).toHaveBeenCalledTimes(1);
    expect(component.cadastroPronto()).toBe(true);
    expect(component.enderecos().length).toBe(1);
  });

  it('deve salvar alterações no perfil quando formulário estiver válido', () => {
    component.perfilForm.setValue({
      nome: 'Samuel Araújo',
      cpf: '52998224725',
      telefone: '(63) 99999-8888'
    });
    component.salvarPerfil();

    expect(meServiceMock.atualizarMeuPerfil).toHaveBeenCalledWith({
      nome: 'Samuel Araújo',
      cpf: '52998224725',
      telefone: '(63) 99999-8888'
    });
  });

  it('deve atualizar um endereço existente via PUT /me/enderecos/:id', () => {
    component.editarEndereco(MOCK_ENDERECO);
    component.enderecoForm.controls.numero.setValue('22');
    component.salvarEndereco();

    expect(meServiceMock.atualizarEndereco).toHaveBeenCalledWith(
      10,
      expect.objectContaining({ rua: 'Quadra 108 Sul', numero: '22', cidade: 'Palmas' })
    );
  });

  it('deve confirmar e excluir endereço', () => {
    component.confirmarExclusaoEndereco(MOCK_ENDERECO);

    expect(dialogOpenSpy).toHaveBeenCalledTimes(1);
    expect(meServiceMock.removerEndereco).toHaveBeenCalledWith(10);
  });
});
