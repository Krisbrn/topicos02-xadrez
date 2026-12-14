import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { beforeEach, describe, expect, it } from 'vitest';

import { JogoCardPreviewComponent } from './jogo-card-preview.component';

describe('JogoCardPreviewComponent', () => {
  let component: JogoCardPreviewComponent;
  let fixture: ComponentFixture<JogoCardPreviewComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [JogoCardPreviewComponent],
      providers: [provideAnimationsAsync()]
    }).compileComponents();

    fixture = TestBed.createComponent(JogoCardPreviewComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('deve exibir fallbacks quando os campos estão vazios', () => {
    expect(component.displayName()).toBe('Nome do Jogo de Xadrez');
    expect(component.fabricantePrincipal()).toBe('Gambito Store');
    expect(component.relogioBadge()).toBe('Sem relógio');
    expect(component.formattedPrice()).toContain('0,00');

    const el: HTMLElement = fixture.nativeElement;
    expect(el.textContent).toContain('Sem imagem');
    expect(el.textContent).toContain('Comprar');
  });

  it('deve renderizar dados preenchidos, chips e estado esgotado corretamente', () => {
    fixture.componentRef.setInput('nome', 'Edição Torneio Oficial');
    fixture.componentRef.setInput('preco', 599.9);
    fixture.componentRef.setInput('descricao', 'Acabamento artesanal em madeira maciça.');
    fixture.componentRef.setInput('estoqueDisponivel', 0);
    fixture.componentRef.setInput('tema', {
      id: 1,
      nome: 'Linha Clássica',
      slug: 'linha-classica',
      corDestaque: '#2e7d32',
      ativo: true,
      acessivelFrontend: true,
      ordemExibicao: 1
    });
    fixture.componentRef.setInput('tabuleiro', {
      id: 2,
      nomeTematico: 'Arena Real',
      material: { id: 1, nome: 'Madeira' },
      fabricante: { id: 1, nome: 'Artesãos do Xadrez', cnpj: '111', telefone: '111' }
    });
    fixture.componentRef.setInput('relogio', {
      id: 3,
      modelo: 'DGT 2010',
      relogioDigital: true
    });
    fixture.detectChanges();

    expect(component.esgotado()).toBe(true);
    expect(component.fabricantePrincipal()).toBe('Artesãos do Xadrez');
    expect(component.relogioBadge()).toBe('Relógio Digital');

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Edição Torneio Oficial');
    expect(text).toContain('Linha Clássica');
    expect(text).toContain('Arena Real');
    expect(text).toContain('Relógio Digital');
    expect(text).toContain('599,90');
    expect(text).toContain('Esgotado');
  });

  it('deve aplicar posicionamento CSS de recorte na imagem do card de preview', () => {
    fixture.componentRef.setInput('imagePreview', {
      imageUrl: 'blob:mock-preview',
      naturalDimensions: { width: 1600, height: 1000 },
      cropState: { focalX: 0.5, focalY: 0.5, zoom: 2 },
      markedForRemoval: false
    });
    fixture.detectChanges();

    const img = (fixture.nativeElement as HTMLElement).querySelector(
      'img.preview-media-image'
    ) as HTMLImageElement | null;

    expect(img).not.toBeNull();
    expect(img!.style.width).toBe('200%');
    expect(img!.style.height).toBe('200%');
    expect(img!.style.left).toBe('-50%');
    expect(img!.style.top).toBe('-50%');
  });
});
