import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { ActivatedRoute, Router, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { JogoXadrezFormComponent } from './jogo-xadrez-form.component';
import { JogoXadrezService } from '../../../core/services/jogo-xadrez.service';
import { KitPecaService } from '../../../core/services/kit-peca.service';
import { TabuleiroService } from '../../../core/services/tabuleiro.service';
import { RelogioService } from '../../../core/services/relogio.service';
import { TemaService } from '../../../core/services/tema.service';

describe('JogoXadrezFormComponent', () => {
  let component: JogoXadrezFormComponent;
  let fixture: ComponentFixture<JogoXadrezFormComponent>;
  let router: Router;

  const mockJogoService = {
    findById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    uploadImagem: vi.fn(),
    deleteImagem: vi.fn()
  };

  const mockKitService = {
    findAll: vi.fn().mockReturnValue(
      of([
        {
          id: 10,
          custoProducao: 90,
          fabricante: { id: 1, nome: 'Mestres do Xadrez', cnpj: '111', telefone: '111' },
          itens: [],
          dataCadastro: ''
        }
      ])
    )
  };

  const mockTabuleiroService = {
    findAll: vi.fn().mockReturnValue(
      of([
        {
          id: 20,
          larguraCm: 45,
          comprimentoCm: 45,
          custoProducao: 120,
          material: { id: 1, nome: 'Nogueira' },
          fabricante: { id: 2, nome: 'Tabuleiros Reais', cnpj: '222', telefone: '222' },
          nomeTematico: 'Arena Clássica',
          dataCadastro: ''
        }
      ])
    )
  };

  const mockRelogioService = {
    findAll: vi.fn().mockReturnValue(
      of([
        {
          id: 30,
          modelo: 'DGT 3000',
          custoProducao: 150,
          relogioDigital: true,
          relogioAnalogico: false
        }
      ])
    )
  };

  const mockTemaService = {
    findAll: vi.fn().mockReturnValue(
      of([
        {
          id: 40,
          nome: 'Linha Clássica',
          slug: 'linha-classica',
          corDestaque: '#1565c0',
          ativo: true,
          acessivelFrontend: true,
          ordemExibicao: 1
        }
      ])
    )
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    mockJogoService.create.mockReturnValue(of({ id: 99 }));
    mockJogoService.uploadImagem.mockReturnValue(of({ id: 99 }));

    await TestBed.configureTestingModule({
      imports: [JogoXadrezFormComponent],
      providers: [
        provideAnimationsAsync(),
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: { get: () => null } } }
        },
        { provide: JogoXadrezService, useValue: mockJogoService },
        { provide: KitPecaService, useValue: mockKitService },
        { provide: TabuleiroService, useValue: mockTabuleiroService },
        { provide: RelogioService, useValue: mockRelogioService },
        { provide: TemaService, useValue: mockTemaService }
      ]
    }).compileComponents();

    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);

    fixture = TestBed.createComponent(JogoXadrezFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('deve atualizar a prévia do card em tempo real ao preencher o formulário', () => {
    component.form.patchValue({
      nome: 'Conjunto Staunton Luxo',
      preco: 749.5,
      descricao: 'Peças com peso profissional e tabuleiro artesanal.',
      estoqueDisponivel: 5,
      kitPecaId: 10,
      tabuleiroId: 20,
      relogioId: 30,
      temaId: 40
    });
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Conjunto Staunton Luxo');
    expect(text).toContain('749,50');
    expect(text).toContain('Linha Clássica');
    expect(text).toContain('Arena Clássica');
    expect(text).toContain('Relógio Digital');
    expect(text).toContain('Tabuleiros Reais');
  });

  it('deve exportar imagem recortada do editor e enviar via uploadImagem ao salvar', async () => {
    const croppedFile = new File([new Uint8Array([1, 2, 3])], 'recorte.webp', {
      type: 'image/webp'
    });

    vi.spyOn(component.imageEditor!, 'needsImageUpload').mockReturnValue(true);
    vi.spyOn(component.imageEditor!, 'exportCroppedFile').mockResolvedValue(croppedFile);

    component.form.patchValue({
      nome: 'Conjunto Staunton Luxo',
      preco: 749.5,
      descricao: 'Peças com peso profissional.',
      estoqueDisponivel: 5,
      kitPecaId: 10,
      tabuleiroId: 20
    });

    component.salvar();
    await fixture.whenStable();

    expect(mockJogoService.create).toHaveBeenCalledOnce();
    expect(mockJogoService.uploadImagem).toHaveBeenCalledWith(99, croppedFile);
    expect(router.navigate).toHaveBeenCalledWith(['/admin/jogo-xadrez']);
  });
});
