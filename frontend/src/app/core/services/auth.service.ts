import { Injectable, signal, inject } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import Keycloak from 'keycloak-js';
import { KeycloakUser } from '../models/auth.model';
import { environment } from '../../../environments/environment';

const TOKEN_KEY = 'xm_access_token';
const REFRESH_TOKEN_KEY = 'xm_refresh_token';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly http = inject(HttpClient);

  private readonly keycloakUrl = environment.keycloak.url;
  private readonly realm = environment.keycloak.realm;
  private readonly clientId = environment.keycloak.clientId;

  private readonly keycloak = new Keycloak({
    url: this.keycloakUrl,
    realm: this.realm,
    clientId: this.clientId
  });

  readonly tokenSignal = signal<string | null>(this.getStoredToken());
  readonly currentUserSignal = signal<KeycloakUser | null>(this.parseUserFromToken(this.getStoredToken()));

  async init(): Promise<boolean> {
    if (typeof window === 'undefined') {
      return false;
    }

    try {
      const authenticated = await this.keycloak.init({
        onLoad: 'login-required',
        pkceMethod: 'S256',
        checkLoginIframe: false
      });

      this.keycloak.onTokenExpired = () => {
        this.keycloak
          .updateToken(30)
          .then((refreshed) => {
            if (refreshed && this.keycloak.token) {
              this.setToken(this.keycloak.token, this.keycloak.refreshToken);
            }
          })
          .catch(() => this.logout());
      };

      if (authenticated && this.keycloak.token) {
        this.setToken(this.keycloak.token, this.keycloak.refreshToken);
      }

      return authenticated;
    } catch (error) {
      console.error('Erro ao inicializar o Keycloak:', error);
      return false;
    }
  }

  get token(): string | null {
    return this.keycloak.token ?? this.tokenSignal();
  }

  get user(): KeycloakUser | null {
    return this.currentUserSignal();
  }

  isAuthenticated(): boolean {
    return Boolean(this.keycloak.authenticated || this.tokenSignal());
  }

  getRoles(): string[] {
    const realmRoles = this.keycloak.tokenParsed?.realm_access?.roles;
    if (Array.isArray(realmRoles) && realmRoles.length > 0) {
      return realmRoles;
    }
    return this.currentUserSignal()?.roles ?? [];
  }

  hasRole(role: string): boolean {
    if (this.keycloak.authenticated) {
      return (
        this.getRoles().includes(role) ||
        this.keycloak.hasRealmRole(role) ||
        this.keycloak.hasResourceRole(role, this.clientId)
      );
    }
    const user = this.currentUserSignal();
    return !!user && user.roles.includes(role);
  }

  async getValidToken(minValiditySeconds = 30): Promise<string | null> {
    if (this.keycloak.authenticated) {
      try {
        const refreshed = await this.keycloak.updateToken(minValiditySeconds);
        if (refreshed && this.keycloak.token) {
          this.setToken(this.keycloak.token, this.keycloak.refreshToken);
        }
      } catch {
        await this.loginWithKeycloak();
        return null;
      }
      return this.keycloak.token ?? null;
    }
    return this.tokenSignal();
  }

  async loginWithKeycloak(redirectUri?: string): Promise<void> {
    await this.keycloak.login({
      redirectUri: redirectUri ?? (typeof window !== 'undefined' ? window.location.href : undefined)
    });
  }

  login(username: string, password: string): Observable<any> {
    const url = `${this.keycloakUrl}/realms/${this.realm}/protocol/openid-connect/token`;
    const body = new HttpParams()
      .set('client_id', this.clientId)
      .set('grant_type', 'password')
      .set('username', username)
      .set('password', password);

    const headers = new HttpHeaders({
      'Content-Type': 'application/x-www-form-urlencoded'
    });

    return this.http.post<any>(url, body.toString(), { headers }).pipe(
      tap((res) => {
        if (res && res.access_token) {
          this.setToken(res.access_token, res.refresh_token);
        }
      })
    );
  }

  setToken(token: string, refreshToken?: string): void {
    if (typeof window !== 'undefined' && window.localStorage) {
      localStorage.setItem(TOKEN_KEY, token);
      if (refreshToken) {
        localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
      }
    }
    this.tokenSignal.set(token);
    this.currentUserSignal.set(this.parseUserFromToken(token));
  }

  logout(): void {
    if (typeof window !== 'undefined' && window.localStorage) {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(REFRESH_TOKEN_KEY);
    }
    this.tokenSignal.set(null);
    this.currentUserSignal.set(null);

    if (this.keycloak.authenticated) {
      this.keycloak.logout({
        redirectUri: typeof window !== 'undefined' ? window.location.origin : undefined
      });
    }
  }

  private getStoredToken(): string | null {
    if (typeof window !== 'undefined' && window.localStorage) {
      return localStorage.getItem(TOKEN_KEY);
    }
    return null;
  }

  private parseUserFromToken(token: string | null): KeycloakUser | null {
    if (!token) return null;
    try {
      const parts = token.split('.');
      if (parts.length < 2) return null;
      const payload = JSON.parse(atob(parts[1]));

      const roles: string[] = [];
      if (payload.realm_access && Array.isArray(payload.realm_access.roles)) {
        roles.push(...payload.realm_access.roles);
      }
      if (payload.resource_access && payload.resource_access[this.clientId]?.roles) {
        roles.push(...payload.resource_access[this.clientId].roles);
      }

      return {
        id: payload.sub,
        username: payload.preferred_username || payload.sub,
        email: payload.email,
        nome: payload.name || payload.given_name || payload.preferred_username || 'Administrador',
        roles
      };
    } catch {
      return {
        username: 'Admin',
        email: 'admin@xadrez.com',
        nome: 'Administrador',
        roles: ['ADMIN']
      };
    }
  }
}

