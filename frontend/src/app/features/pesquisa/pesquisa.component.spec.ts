import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { of } from 'rxjs';
import { vi } from 'vitest';

import { PesquisaComponent } from './pesquisa.component';
import { CatalogoClienteService } from '../../core/services/catalogo-cliente.service';
import { AuthService } from '../../core/services/auth.service';
import { JogoXadrezClienteDTO } from '../../core/models/catalogo-cliente.model';
import { TemaClienteDTO } from '../../core/models/tema.model';

const MOCK_TEMAS: TemaClienteDTO[] = [
  {
    id: 1,
    nome: 'Marvel vs DC',
    slug: 'marvel-vs-dc',
    descricao: 'Confronto Multiverso',
    corDestaque: '#b91c1c',
    ordemExibicao: 1,
    imagemUrl: null
  }
];

const MOCK_JOGOS: JogoXadrezClienteDTO[] = [
  {
    id: 34,
    nome: 'Marvel vs DC — Batalha em Asgard',
    preco: 1199.9,
    descricao: 'Edição especial em Asgard',
    imagemUrl: null,
    tema: { id: 1, nome: 'Marvel vs DC', slug: 'marvel-vs-dc', corDestaque: '#b91c1c' },
    tabuleiro: {
      id: 34,
      tamanho: '8x8 temático',
      nomeTematico: 'Asgard',
      material: { id: 3, nome: 'mármore' },
      fabricante: { id: 3, nome: 'Chess Master' },
      imagemUrl: null
    },
    kitPeca: {
      id: 33,
      nome: 'Confronto Marvel vs Batfamília',
      fabricante: { id: 3, nome: 'Chess Master' },
      itens: [
        {
          id: 1,
          quantidade: 8,
          peca: {
            id: 72,
            cor: 'Branco',
            tipo: 'Peao',
            personagem: 'Demolidor',
            diametroCm: 3.2,
            alturaCm: 5.0
          }
        }
      ],
      imagemUrl: null
    },
    relogio: {
      id: 10,
      modelo: 'D-TOURNEY 1',
      dimensoes: '13x9x4',
      relogioDigital: { incremento: 5, displayDuplo: true, temBuzzer: true, modoTempo: ['FISCHER'] },
      relogioAnalogico: null,
      imagemUrl: null
    }
  },
  {
    id: 3,
    nome: 'Jogo Básico',
    preco: 299.9,
    descricao: 'Jogo simples sem relógio',
    imagemUrl: null,
    tema: null,
    tabuleiro: {
      id: 2,
      tamanho: '10x10',
      material: { id: 2, nome: 'vidro' },
      fabricante: { id: 2, nome: 'Xadrez Brasil' },
      imagemUrl: null
    },
    kitPeca: { id: 1, itens: [], fabricante: { id: 1, nome: 'Xadrez Sports' }, imagemUrl: null },
    relogio: null
  }
];

describe('PesquisaComponent', () => {
  let fixture: ComponentFixture<PesquisaComponent>;
  let component: PesquisaComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PesquisaComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideAnimationsAsync(),
        {
          provide: CatalogoClienteService,
          useValue: {
            findAllJogos: vi.fn().mockReturnValue(of(MOCK_JOGOS)),
            findAllTemas: vi.fn().mockReturnValue(of(MOCK_TEMAS))
          }
        },
        {
          provide: ActivatedRoute,
          useValue: {
            queryParamMap: of(convertToParamMap({ q: 'demolidor' }))
          }
        },
        AuthService
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(PesquisaComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('deve ler o termo de pesquisa da URL e exibir apenas filtros e produtos encontrados (sem Hero)', () => {
    expect(component.searchTerm()).toBe('demolidor');
    expect(component.jogosFiltrados().map((j) => j.id)).toEqual([34]);
    expect(fixture.nativeElement.querySelector('.hero-card')).toBeNull();
    expect(fixture.nativeElement.querySelector('.filters-sidebar')).toBeTruthy();
    expect(fixture.nativeElement.textContent).toContain('1 produto encontrado');
  });

  it('deve combinar filtros laterais (tema, relógio, faixa de preço) e limpar filtros', () => {
    component.limparFiltros();
    expect(component.jogosFiltrados().length).toBe(2);

    component.selecionarRelogio('SEM_RELOGIO');
    expect(component.jogosFiltrados().map((j) => j.id)).toEqual([3]);

    component.limparFiltros();
    component.selecionarFaixa('ACIMA_800');
    expect(component.jogosFiltrados().map((j) => j.id)).toEqual([34]);

    component.selecionarTema('marvel-vs-dc');
    expect(component.jogosFiltrados().map((j) => j.id)).toEqual([34]);

    component.removerChip('tema');
    expect(component.selectedTema()).toBe('TODOS');
  });

  it('deve tornar o card do resultado clicável para /produtos/:id sem botão Ver detalhes', () => {
    const card = fixture.nativeElement.querySelector('.product-card.product-card-clickable');
    const link: HTMLAnchorElement | null = fixture.nativeElement.querySelector('a.product-card-link');

    expect(card).toBeTruthy();
    expect(link?.getAttribute('href')).toBe('/produtos/34');
    expect(fixture.nativeElement.textContent).not.toContain('Ver detalhes');
  });
});
