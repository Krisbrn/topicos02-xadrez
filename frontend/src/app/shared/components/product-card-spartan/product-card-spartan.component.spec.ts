import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { vi } from 'vitest';
import { ProductCardSpartanComponent } from './product-card-spartan.component';
import { ProductCardItem } from '../product-card/product-card.model';
import { AuthService } from '../../../core/services/auth.service';

const MOCK_ITEM: ProductCardItem = {
  id: 7,
  nome: 'Tabuleiro Staunton Nogueira',
  preco: 529.9,
  descricao: 'Conjunto clássico em nogueira maciça com acabamento acetinado.',
  imagemUrl: null,
  fabricante: 'Gambito Atelier',
  mediaAvaliacoes: 4.8,
  totalAvaliacoes: 14,
  badges: [
    { label: 'Clássico', tone: 'theme', accentColor: '#27272a' },
    { label: 'Madeira', tone: 'default' }
  ]
};

describe('ProductCardSpartanComponent', () => {
  let fixture: ComponentFixture<ProductCardSpartanComponent>;
  let component: ProductCardSpartanComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProductCardSpartanComponent],
      providers: [provideRouter([]), provideHttpClient(), AuthService]
    }).compileComponents();

    fixture = TestBed.createComponent(ProductCardSpartanComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('item', MOCK_ITEM);
    fixture.detectChanges();
  });

  it('deve renderizar o card Spartan com data-slot="card", link clicável e ações de compra', () => {
    const card = fixture.nativeElement.querySelector('[data-slot="card"].product-card.product-card-clickable');
    const link: HTMLAnchorElement | null = fixture.nativeElement.querySelector('a.product-card-link');
    const cartBtn: HTMLButtonElement | null = fixture.nativeElement.querySelector('button.card-cart-icon-btn');

    expect(card).toBeTruthy();
    expect(link?.getAttribute('href')).toBe('/produtos/7');
    expect(fixture.nativeElement.querySelectorAll('ng-icon svg').length).toBeGreaterThanOrEqual(2);
    expect(fixture.nativeElement.textContent).toContain('Tabuleiro Staunton Nogueira');
    expect(fixture.nativeElement.textContent).toContain('Comprar');
    expect(cartBtn?.getAttribute('aria-label')).toContain('Adicionar Tabuleiro Staunton Nogueira ao carrinho');
  });

  it('deve emitir comprar e adicionarAoCarrinho ao clicar nos botões', () => {
    const buySpy = vi.fn();
    const cartSpy = vi.fn();
    component.comprar.subscribe(buySpy);
    component.adicionarAoCarrinho.subscribe(cartSpy);

    const buyBtn: HTMLButtonElement = fixture.nativeElement.querySelector('button.card-buy-btn');
    const cartBtn: HTMLButtonElement = fixture.nativeElement.querySelector('button.card-cart-icon-btn');

    buyBtn.click();
    cartBtn.click();

    expect(buySpy).toHaveBeenCalledTimes(1);
    expect(cartSpy).toHaveBeenCalledTimes(1);
  });

  it('deve exibir estado esgotado quando estoqueDisponivel <= 0', () => {
    fixture.componentRef.setInput('item', { ...MOCK_ITEM, estoqueDisponivel: 0 });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Esgotado');
    expect(fixture.nativeElement.querySelector('button.card-buy-btn')).toBeNull();
  });
});
