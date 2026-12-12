import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ProductImagePlaceholderComponent } from './product-image-placeholder.component';

describe('ProductImagePlaceholderComponent', () => {
  let fixture: ComponentFixture<ProductImagePlaceholderComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProductImagePlaceholderComponent]
    }).compileComponents();

    fixture = TestBed.createComponent(ProductImagePlaceholderComponent);
  });

  it('deve exibir placeholder minimalista quando imagemUrl for nula', () => {
    fixture.componentRef.setInput('imagemUrl', null);
    fixture.componentRef.setInput('alt', 'Jogo Clássico Madeira');
    fixture.detectChanges();

    const img = fixture.nativeElement.querySelector('img');
    const placeholder = fixture.nativeElement.querySelector('.placeholder-surface');

    expect(img).toBeNull();
    expect(placeholder).toBeTruthy();
    expect(placeholder.textContent).toContain('Sem imagem');
  });

  it('deve renderizar imagem resolvida com /api quando imagemUrl for informada', () => {
    fixture.componentRef.setInput('imagemUrl', '/cliente/jogo-xadrez/1/imagem');
    fixture.componentRef.setInput('alt', 'Jogo Clássico Madeira');
    fixture.detectChanges();

    const img: HTMLImageElement | null = fixture.nativeElement.querySelector('img');
    expect(img).toBeTruthy();
    expect(img?.getAttribute('src')).toBe('/api/cliente/jogo-xadrez/1/imagem');
    expect(img?.getAttribute('alt')).toBe('Jogo Clássico Madeira');
  });

  it('deve exibir placeholder automaticamente quando ocorrer erro ao carregar a imagem', () => {
    fixture.componentRef.setInput('imagemUrl', '/cliente/jogo-xadrez/99/imagem');
    fixture.detectChanges();

    const img: HTMLImageElement = fixture.nativeElement.querySelector('img');
    expect(img).toBeTruthy();

    img.dispatchEvent(new Event('error'));
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('img')).toBeNull();
    expect(fixture.nativeElement.querySelector('.placeholder-surface')).toBeTruthy();
  });

  it('deve exibir skeleton até o carregamento concluir e aplicar fade-in no load', () => {
    fixture.componentRef.setInput('imagemUrl', '/cliente/jogo-xadrez/1/imagem?v=9f86d081884c');
    fixture.componentRef.setInput('variant', 'detail');
    fixture.detectChanges();

    const img: HTMLImageElement = fixture.nativeElement.querySelector('img');
    expect(fixture.nativeElement.querySelector('.media-skeleton')).toBeTruthy();
    expect(img.classList.contains('is-loaded')).toBe(false);
    expect(img.getAttribute('loading')).toBe('eager');
    expect(img.getAttribute('fetchpriority')).toBe('high');
    expect(img.getAttribute('decoding')).toBe('async');

    img.dispatchEvent(new Event('load'));
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.media-skeleton')).toBeNull();
    expect(img.classList.contains('is-loaded')).toBe(true);
  });
});
