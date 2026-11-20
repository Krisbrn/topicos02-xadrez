import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { describe, it, expect, beforeEach, vi } from 'vitest';

import { KitPecaListComponent } from './kit-peca-list.component';
import { KitPecaService } from '../../../core/services/kit-peca.service';
import { KitPecaResponseDTO } from '../../../core/models/kit-peca.model';

describe('KitPecaListComponent - Filtro de Busca', () => {
  let component: KitPecaListComponent;
  let fixture: ComponentFixture<KitPecaListComponent>;

  const mockKits: KitPecaResponseDTO[] = [
    {
      id: 1,
      custoProducao: 80.0,
      fabricante: { id: 1, nome: 'Xadrez Clássico Brasil', cnpj: '111', telefone: '111' },
      itens: [
        {
          id: 1,
          peca: {
            id: 1,
            cor: 'Preto',
            tipo: 'Rei',
            material: { id: 1, nome: 'Madeira Maciça' },
            diametroCm: 3.5,
            alturaCm: 5.0,
            dataCadastro: ''
          },
          quantidade: 1
        }
      ],
      imagemUrl: null,
      dataCadastro: '2026-04-09T09:00:00'
    },
    {
      id: 2,
      custoProducao: 120.0,
      fabricante: { id: 2, nome: 'Peças & Tabuleiros Premium', cnpj: '222', telefone: '222' },
      itens: [
        {
          id: 2,
          peca: {
            id: 2,
            cor: 'Branco',
            tipo: 'Peão',
            material: { id: 2, nome: 'Mármore Polido' },
            diametroCm: 3.0,
            alturaCm: 4.0,
            dataCadastro: ''
          },
          quantidade: 8
        }
      ],
      imagemUrl: null,
      dataCadastro: '2026-04-09T09:01:00'
    }
  ];

  const mockKitService = {
    findAll: vi.fn().mockReturnValue(of(mockKits)),
    delete: vi.fn().mockReturnValue(of(void 0))
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [KitPecaListComponent],
      providers: [
        provideAnimationsAsync(),
        provideRouter([]),
        { provide: KitPecaService, useValue: mockKitService }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(KitPecaListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('deve inicializar com todos os kits carregados', () => {
    expect(component.dataSource.data).toHaveLength(2);
    expect(component.dataSource.filteredData).toHaveLength(2);
  });

  it('deve filtrar ignorando acentos no nome do fabricante', () => {
    // "classico" deve achar "Xadrez Clássico Brasil"
    component.aplicarFiltro({ target: { value: 'classico' } } as unknown as Event);
    expect(component.dataSource.filteredData).toHaveLength(1);
    expect(component.dataSource.filteredData[0].id).toBe(1);

    // "pecas" deve achar "Peças & Tabuleiros Premium"
    component.aplicarFiltro({ target: { value: 'pecas' } } as unknown as Event);
    expect(component.dataSource.filteredData).toHaveLength(1);
    expect(component.dataSource.filteredData[0].id).toBe(2);
  });

  it('deve filtrar ignorando acentos em objetos aninhados (peças/materiais)', () => {
    // "marmore" ou "mármore" deve achar o kit com material "Mármore Polido"
    component.aplicarFiltro({ target: { value: 'marmore' } } as unknown as Event);
    expect(component.dataSource.filteredData).toHaveLength(1);
    expect(component.dataSource.filteredData[0].id).toBe(2);

    // "peao" deve achar o kit com tipo "Peão"
    component.aplicarFiltro({ target: { value: 'peao' } } as unknown as Event);
    expect(component.dataSource.filteredData).toHaveLength(1);
    expect(component.dataSource.filteredData[0].id).toBe(2);
  });

  it('deve limpar o filtro com limparFiltro', () => {
    const inputMock = { value: 'marmore' } as HTMLInputElement;
    component.aplicarFiltro({ target: inputMock } as unknown as Event);
    expect(component.dataSource.filteredData).toHaveLength(1);

    component.limparFiltro(inputMock);
    expect(inputMock.value).toBe('');
    expect(component.dataSource.filter).toBe('');
    expect(component.dataSource.filteredData).toHaveLength(2);
  });
});
