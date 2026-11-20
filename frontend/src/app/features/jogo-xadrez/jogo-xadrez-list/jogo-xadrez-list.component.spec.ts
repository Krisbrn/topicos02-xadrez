import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { describe, it, expect, beforeEach, vi } from 'vitest';

import { JogoXadrezListComponent } from './jogo-xadrez-list.component';
import { JogoXadrezService } from '../../../core/services/jogo-xadrez.service';
import { JogoXadrez } from '../../../core/models/jogo-xadrez.model';

describe('JogoXadrezListComponent - Filtro de Busca', () => {
  let component: JogoXadrezListComponent;
  let fixture: ComponentFixture<JogoXadrezListComponent>;

  const mockJogos: JogoXadrez[] = [
    {
      id: 1,
      nome: 'Xadrez Clássico Staunton',
      preco: 199.9,
      custoProducao: 80.0,
      estoqueDisponivel: 15,
      descricao: 'Peças em madeira nobre com acabamento artesanal',
      imagemUrl: '/cliente/jogo-xadrez/1/imagem',
      kitPeca: { id: 1, itens: [], custoProducao: 40, fabricante: { id: 1, nome: 'Fab', cnpj: '111', telefone: '111' }, dataCadastro: '' },
      tabuleiro: { id: 1, tamanho: '8x8', custoProducao: 40, material: { id: 1, nome: 'Madeira' }, fabricante: { id: 1, nome: 'Fab', cnpj: '111', telefone: '111' }, dataCadastro: '' },
      dataCadastro: '2026-04-09T09:00:00'
    },
    {
      id: 2,
      nome: 'Edição Especial de Torneio',
      preco: 349.9,
      custoProducao: 120.0,
      estoqueDisponivel: 3,
      descricao: 'Padrão FIDE oficial com tabuleiro dobrável',
      imagemUrl: null,
      kitPeca: { id: 1, itens: [], custoProducao: 60, fabricante: { id: 1, nome: 'Fab', cnpj: '111', telefone: '111' }, dataCadastro: '' },
      tabuleiro: { id: 1, tamanho: '8x8', custoProducao: 60, material: { id: 1, nome: 'Madeira' }, fabricante: { id: 1, nome: 'Fab', cnpj: '111', telefone: '111' }, dataCadastro: '' },
      dataCadastro: '2026-04-09T09:01:00'
    },
    {
      id: 3,
      nome: 'Jogo Magnético Portátil',
      preco: 79.9,
      custoProducao: 30.0,
      estoqueDisponivel: 20,
      descricao: 'Compacto e ideal para viagens',
      imagemUrl: null,
      kitPeca: { id: 1, itens: [], custoProducao: 15, fabricante: { id: 1, nome: 'Fab', cnpj: '111', telefone: '111' }, dataCadastro: '' },
      tabuleiro: { id: 1, tamanho: '8x8', custoProducao: 15, material: { id: 1, nome: 'Madeira' }, fabricante: { id: 1, nome: 'Fab', cnpj: '111', telefone: '111' }, dataCadastro: '' },
      dataCadastro: '2026-04-09T09:02:00'
    }
  ];

  const mockJogoService = {
    findAll: vi.fn().mockReturnValue(of(mockJogos)),
    delete: vi.fn().mockReturnValue(of(void 0))
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [JogoXadrezListComponent],
      providers: [
        provideAnimationsAsync(),
        provideRouter([]),
        { provide: JogoXadrezService, useValue: mockJogoService }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(JogoXadrezListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('deve inicializar com todos os jogos carregados', () => {
    expect(component.dataSource.data).toHaveLength(3);
    expect(component.dataSource.filteredData).toHaveLength(3);
  });

  it('deve filtrar ignorando acentos (termo sem acento buscando dado com acento)', () => {
    // "classico" deve achar "Xadrez Clássico Staunton"
    component.aplicarFiltro({ target: { value: 'classico' } } as unknown as Event);
    expect(component.dataSource.filteredData).toHaveLength(1);
    expect(component.dataSource.filteredData[0].nome).toBe('Xadrez Clássico Staunton');
  });

  it('deve filtrar ignorando acentos (termo com acento buscando dado sem acento ou com acento)', () => {
    // "edição" deve achar "Edição Especial de Torneio"
    component.aplicarFiltro({ target: { value: 'edição' } } as unknown as Event);
    expect(component.dataSource.filteredData).toHaveLength(1);
    expect(component.dataSource.filteredData[0].id).toBe(2);

    // "portatil" sem acento deve achar "Jogo Magnético Portátil"
    component.aplicarFiltro({ target: { value: 'portatil' } } as unknown as Event);
    expect(component.dataSource.filteredData).toHaveLength(1);
    expect(component.dataSource.filteredData[0].id).toBe(3);
  });

  it('deve filtrar ignorando maiúsculas e minúsculas', () => {
    component.aplicarFiltro({ target: { value: 'STAUNTON' } } as unknown as Event);
    expect(component.dataSource.filteredData).toHaveLength(1);
    expect(component.dataSource.filteredData[0].id).toBe(1);

    component.aplicarFiltro({ target: { value: 'torneio' } } as unknown as Event);
    expect(component.dataSource.filteredData).toHaveLength(1);
    expect(component.dataSource.filteredData[0].id).toBe(2);
  });

  it('deve permitir busca por múltiplos termos em campos diferentes', () => {
    // "staunton madeira" -> "staunton" no nome, "madeira" na descrição
    component.aplicarFiltro({ target: { value: 'staunton madeira' } } as unknown as Event);
    expect(component.dataSource.filteredData).toHaveLength(1);
    expect(component.dataSource.filteredData[0].id).toBe(1);
  });

  it('deve limpar o filtro e restaurar todos os jogos ao chamar limparFiltro', () => {
    const inputMock = { value: 'classico' } as HTMLInputElement;
    component.aplicarFiltro({ target: inputMock } as unknown as Event);
    expect(component.dataSource.filteredData).toHaveLength(1);

    component.limparFiltro(inputMock);
    expect(inputMock.value).toBe('');
    expect(component.dataSource.filter).toBe('');
    expect(component.dataSource.filteredData).toHaveLength(3);
  });
});
