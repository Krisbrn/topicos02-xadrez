import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-em-obras',
  standalone: true,
  imports: [CommonModule, MatCardModule, MatButtonModule, MatIconModule],
  templateUrl: './em-obras.component.html',
  styleUrls: ['./em-obras.component.css']
})
export class EmObrasComponent {
  readonly authService = inject(AuthService);

  encerrarSessao(): void {
    this.authService.logout();
  }
}
