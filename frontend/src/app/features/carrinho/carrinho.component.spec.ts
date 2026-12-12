import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { computed, signal } from '@angular/core';
import { of } from 'rxjs';
import { vi } from 'vitest';

import { CarrinhoComponent } from './carrinho.component';
import { CarrinhoService } from '../../core/services/carrinho.service';
import { AuthService } from '../../core/services/auth.service';
import { CarrinhoResponseDTO } from '../../core/models/carrinho.model';

const CART_WITH_ITEMS: CarrinhoResponseDTO = {
  itens: [
    {
      jogoId: 1,
      nome: 'Marvel vs DC — Batalha em Asgard',
      descricao: 'Edição especial no tabuleiro Asgard',
      imagemUrl: null,
      temaNome: 'Marvel vs DC',
      temaSlug: 'marvel-vs-dc',
      temaCorDestaque: '#d32f2f',
      precoUnitario: 1199.9,
      quantidade: 2,
      subtotal: 2399.8,
      estoqueDisponivel: 8,
      disponivel: true,
      estoqueInsuficiente: false,
      adicionadoEm: '2026-12-01T14:00:00Z'
    }
  ],
  totalItensDistintos: 1,
  totalQuantidade: 2,
  subtotal: 2399.8,
  temIndisponiveis: false,
  expiraEmSegundos: 2592000
};

describe('CarrinhoComponent', () => {
  let fixture: ComponentFixture<CarrinhoComponent>;
  let component: CarrinhoComponent;
  let stateSignal: ReturnType<typeof signal<CarrinhoResponseDTO>>;
  let carrinhoServiceMock: {
    carrinho: ReturnType<typeof signal<CarrinhoResponseDTO>>;
    carregando: ReturnType<typeof signal<boolean>>;
    processandoJogoId: ReturnType<typeof signal<number | null>>;
    erro: ReturnType<typeof signal<string | null>>;
    itens: ReturnType<typeof computed>;
    totalItensDistintos: ReturnType<typeof computed>;
    totalQuantidade: ReturnType<typeof computed>;
    subtotal: ReturnType<typeof computed>;
    temIndisponiveis: ReturnType<typeof computed>;
    vazio: ReturnType<typeof computed>;
    carregarCarrinho: ReturnType<typeof vi.fn>;
    atualizarQuantidade: ReturnType<typeof vi.fn>;
    removerItem: ReturnType<typeof vi.fn>;
    limparCarrinho: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    stateSignal = signal<CarrinhoResponseDTO>(CART_WITH_ITEMS);

    carrinhoServiceMock = {
      carrinho: stateSignal,
      carregando: signal(false),
      processandoJogoId: signal<number | null>(null),
      erro: signal<string | null>(null),
      itens: computed(() => stateSignal().itens),
      totalItensDistintos: computed(() => stateSignal().totalItensDistintos),
      totalQuantidade: computed(() => stateSignal().totalQuantidade),
      subtotal: computed(() => stateSignal().subtotal),
      temIndisponiveis: computed(() => stateSignal().temIndisponiveis),
      vazio: computed(() => stateSignal().itens.length === 0),
      carregarCarrinho: vi.fn().mockResolvedValue(CART_WITH_ITEMS),
      atualizarQuantidade: vi.fn().mockReturnValue(of(CART_WITH_ITEMS)),
      removerItem: vi.fn().mockReturnValue(of(CART_WITH_ITEMS)),
      limparCarrinho: vi.fn().mockReturnValue(of(true))
    };

    await TestBed.configureTestingModule({
      imports: [CarrinhoComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideAnimationsAsync(),
        AuthService,
        { provide: CarrinhoService, useValue: carrinhoServiceMock }
      ]
    }).compileComponents();

    const authService = TestBed.inject(AuthService);
    authService.authenticatedSignal.set(true);
    authService.currentUserSignal.set({ username: 'cliente', nome: 'Cliente Teste', roles: ['CLIENTE'] });

    fixture = TestBed.createComponent(CarrinhoComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('deve carregar carrinho ao inicializar e exibir itens e subtotal', () => {
    expect(carrinhoServiceMock.carregarCarrinho).toHaveBeenCalledTimes(1);
    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Marvel vs DC — Batalha em Asgard');
    expect(text).toContain('Resumo do Carrinho');
    expect(text).not.toContain('30 dias');
  });

  it('deve incrementar e decrementar quantidade chamando CarrinhoService', () => {
    const item = CART_WITH_ITEMS.itens[0];

    component.incrementar(item);
    expect(carrinhoServiceMock.atualizarQuantidade).toHaveBeenCalledWith(1, 3);

    component.decrementar(item);
    expect(carrinhoServiceMock.atualizarQuantidade).toHaveBeenCalledWith(1, 1);
  });

  it('deve exibir estado vazio quando não houver itens no carrinho', () => {
    stateSignal.set({
      itens: [],
      totalItensDistintos: 0,
      totalQuantidade: 0,
      subtotal: 0,
      temIndisponiveis: false,
      expiraEmSegundos: null
    });
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Seu carrinho está vazio');
  });
});
