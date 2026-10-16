import { Injectable, signal, inject } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { KeycloakUser } from '../models/auth.model';

const TOKEN_KEY = 'xm_access_token';
const REFRESH_TOKEN_KEY = 'xm_refresh_token';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly http = inject(HttpClient);

  private readonly keycloakUrl = 'http://localhost:8180';
  private readonly realm = 'xadrez-e-comerce';
  private readonly clientId = 'backend-api';
  private readonly clientSecret = 'jOMaZxFV2yr83XoTNIwoFnObpn8cRxKf';

  readonly tokenSignal = signal<string | null>(this.getStoredToken());
  readonly currentUserSignal = signal<KeycloakUser | null>(this.parseUserFromToken(this.getStoredToken()));

  get token(): string | null {
    return this.tokenSignal();
  }

  get user(): KeycloakUser | null {
    return this.currentUserSignal();
  }

  isAuthenticated(): boolean {
    return !!this.tokenSignal();
  }

  hasRole(role: string): boolean {
    const user = this.currentUserSignal();
    return !!user && user.roles.includes(role);
  }

  login(username: string, password: string):Observable<any> {
    const url = `${this.keycloakUrl}/realms/${this.realm}/protocol/openid-connect/token`;
    const body = new HttpParams()
      .set('client_id', this.clientId)
      .set('client_secret', this.clientSecret)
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

