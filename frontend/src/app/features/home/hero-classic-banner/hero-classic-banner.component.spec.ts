import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { beforeEach, describe, expect, it } from 'vitest';

import { HeroClassicBannerComponent } from './hero-classic-banner.component';
import { JogoXadrezClienteDTO } from '../../../core/models/catalogo-cliente.model';

describe('HeroClassicBannerComponent', () => {
  let fixture: ComponentFixture<HeroClassicBannerComponent>;
  let component: HeroClassicBannerComponent;

  const mockJogos: JogoXadrezClienteDTO[] = [
    {
      id: 1,
      nome: 'Jogo Clássico Madeira',
      preco: 449.9,
      descricao: 'Madeira nobre',
      imagemUrl: null,
      mediaAvaliacoes: 4.8,
      totalAvaliacoes: 10
    },
    {
      id: 3,
      nome: 'Jogo Básico',
      preco: 299.9,
      descricao: 'Conjunto clássico inicial',
      imagemUrl: null,
      mediaAvaliacoes: 4.5,
      totalAvaliacoes: 4
    }
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HeroClassicBannerComponent],
      providers: [provideRouter([]), provideAnimationsAsync()]
    }).compileComponents();

    fixture = TestBed.createComponent(HeroClassicBannerComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('deve renderizar o anúncio da Linha Clássica com link para /temas/classico', () => {
    const cta = fixture.nativeElement.querySelector('a.cta-primary') as HTMLAnchorElement | null;
    expect(cta).toBeTruthy();
    expect(cta?.getAttribute('href')).toBe('/temas/classico');
    expect(fixture.nativeElement.textContent).toContain('Linha Clássica');
    expect(fixture.nativeElement.textContent).toContain('Explorar Linha Clássica');
  });

  it('deve exibir menor preço, contagem e destaques quando receber jogos clássicos', () => {
    fixture.componentRef.setInput('jogosClassicos', mockJogos);
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent ?? '';
    expect(text).toContain('299,90');
    expect(text).toContain('2 conjuntos');
    expect(text).toContain('Jogo Clássico Madeira');
  });

  it('deve renderizar apenas o CTA principal sem o botão Ver outras vitrines', () => {
    expect(fixture.nativeElement.textContent).not.toContain('Ver outras vitrines');
    expect(fixture.nativeElement.querySelectorAll('.banner-actions button').length).toBe(0);
  });
});
