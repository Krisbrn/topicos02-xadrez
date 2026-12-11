import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { MatDialog } from '@angular/material/dialog';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';

import { HomeComponent } from './home.component';
import { CatalogoClienteService } from '../../core/services/catalogo-cliente.service';
import { AuthService } from '../../core/services/auth.service';
import { JogoXadrezClienteDTO } from '../../core/models/catalogo-cliente.model';

const MOCK_JOGOS: JogoXadrezClienteDTO[] = [
  {
    id: 1,
    nome: 'Jogo Clássico Madeira',
    preco: 449.9,
    descricao: 'Jogo completo com kit clássico e tabuleiro de madeira',
    imagemUrl: null,
    tabuleiro: {
      id: 1,
      tamanho: '8x8',
      material: { id: 1, nome: 'madeira' },
      fabricante: { id: 1, nome: 'Xadrez Sports' },
      imagemUrl: null
    },
    kitPeca: { id: 1, fabricante: { id: 1, nome: 'Xadrez Sports' }, itens: [], imagemUrl: null },
    relogio: null
  },
  {
    id: 2,
    nome: 'Jogo Premium Mármore',
    preco: 899.9,
    descricao: 'Jogo completo premium para coleção e torneio',
    imagemUrl: null,
    tabuleiro: {
      id: 3,
      tamanho: '8x8 premium',
      material: { id: 3, nome: 'mármore' },
      fabricante: { id: 3, nome: 'Chess Master' },
      imagemUrl: null
    },
    kitPeca: { id: 2, fabricante: { id: 2, nome: 'Xadrez Brasil' }, itens: [], imagemUrl: null },
    relogio: null
  }
];

describe('HomeComponent', () => {
  let fixture: ComponentFixture<HomeComponent>;
  let component: HomeComponent;
  let router: Router;
  let catalogoServiceMock: {
    findAllJogos: ReturnType<typeof vi.fn>;
    findAllTemas: ReturnType<typeof vi.fn>;
  };
  let dialogOpenSpy: ReturnType<typeof vi.fn>;
  let authService: AuthService;

  beforeEach(async () => {
    catalogoServiceMock = {
      findAllJogos: vi.fn().mockReturnValue(of(MOCK_JOGOS)),
      findAllTemas: vi.fn().mockReturnValue(of([]))
    };
    dialogOpenSpy = vi.fn();

    await TestBed.configureTestingModule({
      imports: [HomeComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideAnimationsAsync(),
        { provide: CatalogoClienteService, useValue: catalogoServiceMock },
        AuthService
      ]
    })
      .overrideProvider(MatDialog, { useValue: { open: dialogOpenSpy } })
      .compileComponents();

    router = TestBed.inject(Router);
    authService = TestBed.inject(AuthService);
    authService.clearSession();

    fixture = TestBed.createComponent(HomeComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('deve carregar jogos do backend e exibir placeholders quando imagemUrl for nula', () => {
    expect(catalogoServiceMock.findAllJogos).toHaveBeenCalledTimes(1);
    expect(component.jogos().length).toBe(2);

    const placeholders = fixture.nativeElement.querySelectorAll('.placeholder-surface');
    expect(placeholders.length).toBeGreaterThanOrEqual(2);
  });

  it('deve navegar para /pesquisa com o termo informado ao submeter busca', () => {
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    component.searchTerm.set('  asgard  ');
    component.irParaPesquisa();

    expect(navigateSpy).toHaveBeenCalledWith(['/pesquisa'], {
      queryParams: { q: 'asgard' }
    });
  });

  it('deve manter a barra de busca completa no cabeçalho sem botão redundante Pesquisar em header-actions', () => {
    const headerActions: HTMLElement | null = fixture.nativeElement.querySelector('.store-header .header-actions');
    const searchForm: HTMLFormElement | null = fixture.nativeElement.querySelector('.store-header form.header-search');
    const searchInput: HTMLInputElement | null = searchForm?.querySelector('input[type="search"]') ?? null;
    const submitButton: HTMLButtonElement | null = searchForm?.querySelector('button[type="submit"][aria-label="Pesquisar"]') ?? null;

    expect(headerActions).toBeTruthy();
    expect(headerActions?.querySelector('a[href="/pesquisa"], a[ng-reflect-router-link="/pesquisa"]')).toBeNull();
    expect(headerActions?.textContent).not.toContain('Pesquisar');

    expect(searchForm).toBeTruthy();
    expect(searchInput).toBeTruthy();
    expect(submitButton).toBeTruthy();
    expect(submitButton?.textContent?.trim()).toBe('arrow_forward');

    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    searchInput!.value = 'batman';
    searchInput!.dispatchEvent(new Event('input'));
    searchForm!.dispatchEvent(new Event('submit'));

    expect(navigateSpy).toHaveBeenCalledWith(['/pesquisa'], {
      queryParams: { q: 'batman' }
    });
  });

  it('deve abrir o modal de detalhes ao clicar em ver detalhes', () => {
    component.abrirDetalhes(MOCK_JOGOS[0]);
    expect(dialogOpenSpy).toHaveBeenCalledTimes(1);
    expect(dialogOpenSpy.mock.calls[0][1].data).toEqual(MOCK_JOGOS[0]);
  });

  it('deve exibir botão Entrar para anônimo e Painel Admin para usuário ADMIN', () => {
    expect(fixture.nativeElement.textContent).toContain('Entrar');
    expect(fixture.nativeElement.textContent).not.toContain('Painel Admin');

    authService.authenticatedSignal.set(true);
    authService.currentUserSignal.set({ nome: 'Admin', username: 'admin', roles: ['ADMIN'] });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Painel Admin');
  });

  it('deve exibir cabeçalho compacto no Hero Banner com cupons promocionais e sem elementos redundantes', () => {
    const heroCard: HTMLElement | null = fixture.nativeElement.querySelector('.hero-card');
    const heroCoupons = heroCard?.querySelector('app-hero-coupons');

    expect(heroCard).toBeTruthy();
    expect(heroCard?.querySelector('.hero-top')).toBeTruthy();
    expect(heroCard?.querySelector('.hero-stats')).toBeNull();
    expect(heroCard?.querySelector('.hero-subtitle')).toBeNull();
    expect(heroCard?.textContent).not.toContain('Pesquisar no Catálogo');
    expect(heroCard?.textContent).toContain('Coleção Gambito Store');
    expect(heroCard?.textContent).toContain('Explorar Vitrines Temáticas');

    expect(heroCoupons).toBeTruthy();
    expect(heroCoupons?.textContent).toContain('DESC_PERC_20');
    expect(heroCoupons?.textContent).toContain('DESC_FIXO_50');
    expect(heroCoupons?.textContent).toContain('CUPOM_FRETE');
  });

  it('deve exibir mensagem de erro amigável caso o carregamento falhe', () => {
    catalogoServiceMock.findAllJogos.mockReturnValueOnce(throwError(() => new Error('offline')));
    component.carregarCatalogo();
    fixture.detectChanges();

    expect(component.erroCarregamento()).toBeTruthy();
    expect(fixture.nativeElement.textContent).toContain('Erro ao carregar o catálogo');
  });
});
