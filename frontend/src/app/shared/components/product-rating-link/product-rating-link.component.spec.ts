import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { vi } from 'vitest';
import { ProductRatingLinkComponent } from './product-rating-link.component';

describe('ProductRatingLinkComponent', () => {
  let fixture: ComponentFixture<ProductRatingLinkComponent>;
  let router: Router;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProductRatingLinkComponent],
      providers: [provideRouter([])]
    }).compileComponents();

    router = TestBed.inject(Router);
    fixture = TestBed.createComponent(ProductRatingLinkComponent);
  });

  it('deve exibir 5 estrelas vazias, "Sem avaliações" e link para #avaliacoes quando total for 0', () => {
    fixture.componentRef.setInput('jogoId', 35);
    fixture.componentRef.setInput('jogoNome', 'Marvel vs DC — Edição Multiverso');
    fixture.componentRef.setInput('media', 0);
    fixture.componentRef.setInput('total', 0);
    fixture.detectChanges();

    const link: HTMLAnchorElement | null = fixture.nativeElement.querySelector('a.product-rating-link');
    expect(link).toBeTruthy();
    expect(link?.getAttribute('href')).toBe('/produtos/35#avaliacoes');
    expect(link?.getAttribute('aria-label')).toContain('sem avaliações');
    expect(fixture.nativeElement.textContent).toContain('Sem avaliações');
    expect(fixture.nativeElement.querySelectorAll('.star-icon.filled').length).toBe(0);
  });

  it('deve exibir nota média, contagem e aria-label acessível quando houver avaliações', () => {
    fixture.componentRef.setInput('jogoId', 35);
    fixture.componentRef.setInput('jogoNome', 'Marvel vs DC — Edição Multiverso');
    fixture.componentRef.setInput('media', 4.7);
    fixture.componentRef.setInput('total', 3);
    fixture.detectChanges();

    const link: HTMLAnchorElement | null = fixture.nativeElement.querySelector('a.product-rating-link');
    expect(link?.getAttribute('href')).toBe('/produtos/35#avaliacoes');
    expect(link?.getAttribute('aria-label')).toContain('nota 4.7 de 5 em 3 avaliações');
    expect(fixture.nativeElement.textContent).toContain('4.7');
    expect(fixture.nativeElement.textContent).toContain('(3)');
    expect(fixture.nativeElement.textContent).not.toContain('Sem avaliações');
  });

  it('deve emitir ratingClick ao clicar no link', () => {
    const navigateSpy = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    fixture.componentRef.setInput('jogoId', 1);
    fixture.componentRef.setInput('jogoNome', 'Jogo Clássico');
    fixture.componentRef.setInput('media', 5);
    fixture.componentRef.setInput('total', 1);
    fixture.detectChanges();

    const clickSpy = vi.fn();
    fixture.componentInstance.ratingClick.subscribe(clickSpy);

    const link: HTMLAnchorElement | null = fixture.nativeElement.querySelector('a.product-rating-link');
    expect(link?.getAttribute('aria-label')).toContain('1 avaliação');
    link?.click();

    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(navigateSpy).toHaveBeenCalledTimes(1);
  });
});
