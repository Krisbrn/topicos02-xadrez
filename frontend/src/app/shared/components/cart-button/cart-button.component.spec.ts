import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { MatSnackBar } from '@angular/material/snack-bar';
import { vi } from 'vitest';
import { CartButtonComponent } from './cart-button.component';
import { AuthService } from '../../../core/services/auth.service';
import { CarrinhoService } from '../../../core/services/carrinho.service';

describe('CartButtonComponent', () => {
  let authService: AuthService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [CartButtonComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        AuthService,
        CarrinhoService,
        { provide: MatSnackBar, useValue: { open: vi.fn() } }
      ]
    });

    authService = TestBed.inject(AuthService);
  });

  it('deve exibir o botão do carrinho para visitante e CLIENTE', () => {
    authService.clearSession();
    const fixture = TestBed.createComponent(CartButtonComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('button.cart-icon-btn')).not.toBeNull();

    authService.authenticatedSignal.set(true);
    authService.currentUserSignal.set({ username: 'cliente', roles: ['CLIENTE'] });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('button.cart-icon-btn')).not.toBeNull();
  });

  it('deve ocultar completamente o botão do carrinho para ADMIN', () => {
    authService.authenticatedSignal.set(true);
    authService.currentUserSignal.set({ username: 'admin', roles: ['ADMIN', 'CLIENTE'] });

    const fixture = TestBed.createComponent(CartButtonComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('button.cart-icon-btn')).toBeNull();
  });
});
