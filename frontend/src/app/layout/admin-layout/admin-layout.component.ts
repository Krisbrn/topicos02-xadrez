import { Component, DestroyRef, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { BreakpointObserver } from '@angular/cdk/layout';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatListModule } from '@angular/material/list';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatMenuModule } from '@angular/material/menu';
import { MatChipsModule } from '@angular/material/chips';
import { MatTooltipModule } from '@angular/material/tooltip';

import { AuthService } from '../../core/services/auth.service';
import { LoadingService } from '../../core/services/loading.service';

export const ADMIN_MOBILE_BREAKPOINT = '(max-width: 960px)';

@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    MatToolbarModule,
    MatSidenavModule,
    MatListModule,
    MatIconModule,
    MatButtonModule,
    MatProgressBarModule,
    MatMenuModule,
    MatChipsModule,
    MatTooltipModule
  ],
  templateUrl: './admin-layout.component.html',
  styleUrls: ['./admin-layout.component.css']
})
export class AdminLayoutComponent {
  readonly authService = inject(AuthService);
  readonly loadingService = inject(LoadingService);
  private readonly breakpointObserver = inject(BreakpointObserver);
  private readonly destroyRef = inject(DestroyRef);

  readonly isMobile = signal(this.breakpointObserver.isMatched(ADMIN_MOBILE_BREAKPOINT));
  readonly sidebarOpened = signal(!this.isMobile());

  constructor() {
    this.breakpointObserver
      .observe([ADMIN_MOBILE_BREAKPOINT])
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((state) => {
        this.isMobile.set(state.matches);
        this.sidebarOpened.set(!state.matches);
      });
  }

  toggleSidebar(): void {
    this.sidebarOpened.update((opened) => !opened);
  }

  onSidenavOpenedChange(opened: boolean): void {
    this.sidebarOpened.set(opened);
  }

  closeOnMobile(): void {
    if (this.isMobile()) {
      this.sidebarOpened.set(false);
    }
  }

  logout(): void {
    this.authService.logout();
  }
}
