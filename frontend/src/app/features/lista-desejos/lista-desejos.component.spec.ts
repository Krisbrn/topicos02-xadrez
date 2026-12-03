import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { signal } from '@angular/core';
import { of } from 'rxjs';
import { vi } from 'vitest';

import { ListaDesejosComponent } from './lista-desejos.component';
import { ListaDesejosService } from '../../core/services/lista-desejos.service';
import { CarrinhoService } from '../../core/services/carrinho.service';
import { AuthService } from '../../core/services/auth.service';
import { JogoDesejoDTO } from '../../core/models/lista-desejos.model';

describe('ListaDesejosComponent', () => {
  let fixture: ComponentFixture<ListaDesejosComponent>;
  let jogosSignal: ReturnType<typeof signal<JogoDesejoDTO[]>>;
  let carregandoSignal: ReturnType<typeof signal<boolean>>;
  let erroSignal: ReturnType<typeof signal<string | null>>;
  let listaServiceMock: {
    jogos: ReturnType<typeof signal<JogoDesejoDTO[]>>;
    totalItens: () => number;
    vazia: () => boolean;
    carregando: ReturnType<typeof signal<boolean>>;
    erro: ReturnType<typeof signal<string | null>>;
    processandoJogoId: ReturnType<typeof signal<number | null>>;
    carregarLista: ReturnType<typeof vi.fn>;
    remover: ReturnType<typeof vi.fn>;
  };
  let carrinhoServiceMock: {
    totalQuantidade: ReturnType<typeof signal<number>>;
    processandoJogoId: ReturnType<typeof signal<number | null>>;
    adicionarItem: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    jogosSignal = signal<JogoDesejoDTO[]>([
      { id: 1, nome: 'Jogo Staunton Oficial', preco: 599.9, imagemUrl: null }
    ]);
    carregandoSignal = signal<boolean>(false);
    erroSignal = signal<string | null>(null);

    listaServiceMock = {
      jogos: jogosSignal,
      totalItens: () => jogosSignal().length,
      vazia: () => jogosSignal().length === 0,
      carregando: carregandoSignal,
      erro: erroSignal,
      processandoJogoId: signal<number | null>(null),
      carregarLista: vi.fn().mockResolvedValue({ id: 1, jogos: jogosSignal() }),
      remover: vi.fn().mockReturnValue(of(true))
    };

    carrinhoServiceMock = {
      totalQuantidade: signal<number>(0),
      processandoJogoId: signal<number | null>(null),
      adicionarItem: vi.fn().mockReturnValue(of(null))
    };

    await TestBed.configureTestingModule({
      imports: [ListaDesejosComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideAnimationsAsync(),
        AuthService,
        { provide: ListaDesejosService, useValue: listaServiceMock },
        { provide: CarrinhoService, useValue: carrinhoServiceMock }
      ]
    }).compileComponents();

    const authService = TestBed.inject(AuthService);
    authService.authenticatedSignal.set(true);
    authService.currentUserSignal.set({ username: 'cliente', nome: 'Cliente', roles: ['CLIENTE'] });

    fixture = TestBed.createComponent(ListaDesejosComponent);
    fixture.detectChanges();
  });

  it('deve carregar e exibir os jogos salvos na lista de desejos', () => {
    expect(listaServiceMock.carregarLista).toHaveBeenCalledTimes(1);
    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Lista de Desejos');
    expect(text).toContain('Jogo Staunton Oficial');
  });

  it('deve exibir estado vazio quando não houver favoritos', () => {
    jogosSignal.set([]);
    fixture.detectChanges();
    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Sua lista de desejos está vazia');
  });

  it('deve adicionar item ao carrinho e remover item da lista', () => {
    const jogo = jogosSignal()[0];
    fixture.componentInstance.adicionarAoCarrinho(jogo);
    expect(carrinhoServiceMock.adicionarItem).toHaveBeenCalledWith(1, 1);

    fixture.componentInstance.remover(jogo);
    expect(listaServiceMock.remover).toHaveBeenCalledWith(1);
  });
});
