import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { AuthProvidersResponse, AuthSessionResponse, AuthUser } from '../models/auth.model';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly authBaseUrl = `${environment.apiUrl}/auth`;

  readonly authenticatedSignal = signal<boolean>(false);
  readonly currentUserSignal = signal<AuthUser | null>(null);
  readonly isAdminSignal = computed<boolean>(
    () => this.authenticatedSignal() && (this.currentUserSignal()?.roles.includes('ADMIN') ?? false)
  );

  async init(): Promise<boolean> {
    if (typeof window === 'undefined') {
      return false;
    }

    try {
      const session = await firstValueFrom(
        this.http.get<AuthSessionResponse>(`${this.authBaseUrl}/me`)
      );

      if (session?.authenticated && session.user) {
        this.authenticatedSignal.set(true);
        this.currentUserSignal.set({
          ...session.user,
          roles: Array.isArray(session.user.roles) ? session.user.roles : []
        });
        return true;
      }

      this.clearSession();
      return false;
    } catch (error) {
      console.error('Erro ao consultar sessão de autenticação no backend:', error);
      this.clearSession();
      return false;
    }
  }

  get user(): AuthUser | null {
    return this.currentUserSignal();
  }

  isAuthenticated(): boolean {
    return this.authenticatedSignal();
  }

  getRoles(): string[] {
    return this.currentUserSignal()?.roles ?? [];
  }

  hasRole(role: string): boolean {
    return this.authenticatedSignal() && this.getRoles().includes(role);
  }

  isAdmin(): boolean {
    return this.isAdminSignal();
  }

  canPurchase(): boolean {
    return !this.isAdminSignal();
  }

  async getProviders(): Promise<AuthProvidersResponse> {
    if (typeof window === 'undefined') {
      return { googleEnabled: false };
    }

    try {
      const response = await firstValueFrom(
        this.http.get<AuthProvidersResponse>(`${this.authBaseUrl}/providers`)
      );
      return { googleEnabled: Boolean(response?.googleEnabled) };
    } catch (error) {
      console.error('Erro ao consultar provedores de autenticação no backend:', error);
      return { googleEnabled: false };
    }
  }

  getLoginUrl(idpHint?: string): string {
    if (idpHint && idpHint.trim()) {
      return `${this.authBaseUrl}/login?kc_idp_hint=${encodeURIComponent(idpHint.trim())}`;
    }
    return `${this.authBaseUrl}/login`;
  }

  login(): void {
    if (typeof window !== 'undefined') {
      window.location.assign(this.getLoginUrl());
    }
  }

  loginWithGoogle(): void {
    if (typeof window !== 'undefined') {
      window.location.assign(this.getLoginUrl('google'));
    }
  }

  logout(): void {
    this.clearSession();
    if (typeof window !== 'undefined') {
      window.location.assign(`${this.authBaseUrl}/logout`);
    }
  }

  clearSession(): void {
    this.authenticatedSignal.set(false);
    this.currentUserSignal.set(null);
  }
}
