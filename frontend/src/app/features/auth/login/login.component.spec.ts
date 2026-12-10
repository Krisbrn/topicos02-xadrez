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
    getProviders: ReturnType<typeof vi.fn>;
  };

  async function createComponent(
    queryParams: Record<string, string> = {},
    googleEnabled = true
  ): Promise<void> {
    authServiceMock = {
      login: vi.fn(),
      loginWithGoogle: vi.fn(),
      getProviders: vi.fn().mockResolvedValue({ googleEnabled })
    };

    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              queryParamMap: convertToParamMap(queryParams)
            }
          }
        },
        { provide: AuthService, useValue: authServiceMock }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(LoginComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  beforeEach(async () => {
    await createComponent();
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

  it('deve acionar login com Google ao chamar entrarComGoogle() quando habilitado', () => {
    fixture.componentInstance.entrarComGoogle();
    expect(authServiceMock.loginWithGoogle).toHaveBeenCalledTimes(1);
    expect(fixture.componentInstance.redirectingProvider()).toBe('google');
  });

  it('deve manter o botão Google visível porém desabilitado com aviso quando provedor estiver inativo', async () => {
    await createComponent({}, false);

    const googleButton = fixture.nativeElement.querySelector('.google-button') as HTMLButtonElement;
    expect(googleButton).toBeTruthy();
    expect(googleButton.disabled).toBe(true);
    expect(fixture.nativeElement.textContent as string).toContain('Login com Google indisponível no momento');

    fixture.componentInstance.entrarComGoogle();
    expect(authServiceMock.loginWithGoogle).not.toHaveBeenCalled();
  });

  it('deve exibir mensagem de cancelamento quando retornar com error=access_denied', async () => {
    await createComponent({ error: 'access_denied' }, true);

    expect(fixture.nativeElement.textContent as string).toContain('O login foi cancelado.');
  });
});
