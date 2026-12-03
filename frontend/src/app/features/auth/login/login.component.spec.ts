import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { vi } from 'vitest';

import { LoginComponent } from './login.component';
import { AuthService } from '../../../core/services/auth.service';

describe('LoginComponent', () => {
  let fixture: ComponentFixture<LoginComponent>;
  let authServiceMock: {
    login: ReturnType<typeof vi.fn>;
    loginWithGoogle: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    authServiceMock = {
      login: vi.fn(),
      loginWithGoogle: vi.fn()
    };

    await TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              queryParamMap: convertToParamMap({})
            }
          }
        },
        { provide: AuthService, useValue: authServiceMock }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(LoginComponent);
    fixture.detectChanges();
  });

  it('deve exibir opções de login tradicional e login com Google', () => {
    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Entrar com usuário e senha');
    expect(text).toContain('Entrar com Google');
  });

  it('deve acionar login tradicional ao chamar entrar()', () => {
    fixture.componentInstance.entrar();
    expect(authServiceMock.login).toHaveBeenCalledTimes(1);
    expect(fixture.componentInstance.redirectingProvider()).toBe('keycloak');
  });

  it('deve acionar login com Google ao chamar entrarComGoogle()', () => {
    fixture.componentInstance.entrarComGoogle();
    expect(authServiceMock.loginWithGoogle).toHaveBeenCalledTimes(1);
    expect(fixture.componentInstance.redirectingProvider()).toBe('google');
  });
});
