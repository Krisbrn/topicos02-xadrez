import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';

import { TemaVitrineComponent } from './tema-vitrine.component';
import { CatalogoClienteService } from '../../core/services/catalogo-cliente.service';
import { AuthService } from '../../core/services/auth.service';
import { TemaClienteDTO } from '../../core/models/tema.model';
import { JogoXadrezClienteDTO } from '../../core/models/catalogo-cliente.model';

const MOCK_TEMA: TemaClienteDTO = {
  id: 1,
  nome: 'Marvel vs DC',
  slug: 'marvel-vs-dc',
  descricao: 'Confronto entre heróis Marvel e DC Batfamília.',
  corDestaque: '#b91c1c',
  ordemExibicao: 1,
  imagemUrl: null
};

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
    relogio: null
  }
];

describe('TemaVitrineComponent', () => {
  let fixture: ComponentFixture<TemaVitrineComponent>;
  let component: TemaVitrineComponent;
  let catalogoServiceMock: {
    findTemaBySlug: ReturnType<typeof vi.fn>;
    findJogosByTemaSlug: ReturnType<typeof vi.fn>;
    findAllTemas: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    catalogoServiceMock = {
      findTemaBySlug: vi.fn().mockReturnValue(of(MOCK_TEMA)),
      findJogosByTemaSlug: vi.fn().mockReturnValue(of(MOCK_JOGOS)),
      findAllTemas: vi.fn().mockReturnValue(of([MOCK_TEMA]))
    };

    await TestBed.configureTestingModule({
      imports: [TemaVitrineComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideAnimationsAsync(),
        { provide: CatalogoClienteService, useValue: catalogoServiceMock },
        {
          provide: ActivatedRoute,
          useValue: { paramMap: of(convertToParamMap({ slug: 'marvel-vs-dc' })) }
        },
        AuthService
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(TemaVitrineComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('deve carregar vitrine temática e exibir jogos do tema com cenário e busca por personagem', () => {
    expect(catalogoServiceMock.findTemaBySlug).toHaveBeenCalledWith('marvel-vs-dc');
    expect(component.tema()?.nome).toBe('Marvel vs DC');
    expect(component.jogos().length).toBe(1);
    expect(fixture.nativeElement.textContent).toContain('Asgard');

    component.searchTerm.set('demolidor');
    expect(component.jogosFiltrados().length).toBe(1);

    component.searchTerm.set('inexistente');
    expect(component.jogosFiltrados().length).toBe(0);
  });

  it('deve tornar o card da vitrine clicável para /produtos/:id sem botão Ver detalhes', () => {
    const card = fixture.nativeElement.querySelector('.product-card.product-card-clickable');
    const link: HTMLAnchorElement | null = fixture.nativeElement.querySelector('a.product-card-link');

    expect(card).toBeTruthy();
    expect(link?.getAttribute('href')).toBe('/produtos/34');
    expect(fixture.nativeElement.textContent).not.toContain('Ver detalhes');
  });

  it('deve exibir estado de vitrine não encontrada quando o tema retornar 404 (soft delete)', () => {
    catalogoServiceMock.findTemaBySlug.mockReturnValueOnce(throwError(() => new Error('404')));
    component.carregarVitrine('tema-excluido');
    fixture.detectChanges();

    expect(component.naoEncontrado()).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('Vitrine temática não encontrada');
  });
});
