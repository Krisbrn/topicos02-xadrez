import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, RouterModule, MatCardModule, MatButtonModule, MatIconModule],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
export class LoginComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly route = inject(ActivatedRoute);

  readonly sessionExpired = signal<boolean>(
    this.route.snapshot.queryParamMap.get('expired') === 'true'
  );
  readonly authError = signal<string | null>(
    this.buildAuthError(this.route.snapshot.queryParamMap.get('error'))
  );
  readonly googleEnabled = signal<boolean>(true);
  readonly redirectingProvider = signal<'keycloak' | 'google' | null>(null);

  ngOnInit(): void {
    void this.carregarProvedores();
  }

  entrar(): void {
    this.redirectingProvider.set('keycloak');
    this.authService.login();
  }

  entrarComGoogle(): void {
    if (!this.googleEnabled()) {
      return;
    }
    this.redirectingProvider.set('google');
    this.authService.loginWithGoogle();
  }

  private async carregarProvedores(): Promise<void> {
    const providers = await this.authService.getProviders();
    this.googleEnabled.set(providers.googleEnabled);
  }

  private buildAuthError(errorCode: string | null): string | null {
    if (!errorCode) {
      return null;
    }
    if (errorCode === 'access_denied') {
      return 'O login foi cancelado. Você pode tentar novamente com sua conta ou com o Google.';
    }
    return 'A autenticação não foi concluída. Você pode tentar novamente com sua conta ou com o Google.';
  }
}
