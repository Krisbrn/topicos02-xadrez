import { Component, inject, signal } from '@angular/core';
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
export class LoginComponent {
  private readonly authService = inject(AuthService);
  private readonly route = inject(ActivatedRoute);

  readonly sessionExpired = signal<boolean>(
    this.route.snapshot.queryParamMap.get('expired') === 'true'
  );
  readonly authError = signal<string | null>(
    this.route.snapshot.queryParamMap.get('error')
      ? 'A autenticação não foi concluída. Você pode tentar novamente com sua conta ou com o Google.'
      : null
  );
  readonly redirectingProvider = signal<'keycloak' | 'google' | null>(null);

  entrar(): void {
    this.redirectingProvider.set('keycloak');
    this.authService.login();
  }

  entrarComGoogle(): void {
    this.redirectingProvider.set('google');
    this.authService.loginWithGoogle();
  }
}
