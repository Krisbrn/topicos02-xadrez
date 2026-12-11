import { Component, DestroyRef, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';

import { CUPONS_DESTAQUE, CupomDestaque } from '../../../core/config/cupons-destaque.config';
import { TipoCupomDesconto } from '../../../core/models/cupom.model';

@Component({
  selector: 'app-hero-coupons',
  standalone: true,
  imports: [CommonModule, MatButtonModule, MatIconModule, MatSnackBarModule],
  templateUrl: './hero-coupons.component.html',
  styleUrls: ['./hero-coupons.component.css']
})
export class HeroCouponsComponent {
  private readonly snackBar = inject(MatSnackBar);
  private readonly destroyRef = inject(DestroyRef);

  private readonly dateFormatter = new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'UTC'
  });

  private resetTimer: ReturnType<typeof setTimeout> | null = null;

  readonly cupons: readonly CupomDestaque[] = CUPONS_DESTAQUE;
  readonly copiedCode = signal<string | null>(null);

  constructor() {
    this.destroyRef.onDestroy(() => {
      if (this.resetTimer) {
        clearTimeout(this.resetTimer);
      }
    });
  }

  async copiarCupom(cupom: CupomDestaque): Promise<void> {
    const copiado = await this.escreverNoClipboard(cupom.codigo);

    if (copiado) {
      this.copiedCode.set(cupom.codigo);
      if (this.resetTimer) {
        clearTimeout(this.resetTimer);
      }
      this.resetTimer = setTimeout(() => {
        if (this.copiedCode() === cupom.codigo) {
          this.copiedCode.set(null);
        }
      }, 2500);

      this.snackBar.open(
        `Cupom ${cupom.codigo} copiado! Aplique no checkout para usar.`,
        'Fechar',
        { duration: 3500 }
      );
      return;
    }

    this.snackBar.open(
      `Use o código ${cupom.codigo} diretamente no checkout.`,
      'Fechar',
      { duration: 4000 }
    );
  }

  formatarValidade(isoDate: string): string {
    if (!isoDate) {
      return 'Sem expiração';
    }
    const parsed = new Date(`${isoDate}T00:00:00Z`);
    if (Number.isNaN(parsed.getTime())) {
      return isoDate;
    }
    return `Até ${this.dateFormatter.format(parsed)}`;
  }

  getTicketClass(tipo: TipoCupomDesconto): string {
    switch (tipo) {
      case 'PERCENTUAL':
        return 'ticket-percentual';
      case 'FIXO':
        return 'ticket-fixo';
      case 'FRETEGRATIS':
        return 'ticket-frete';
    }
  }

  private async escreverNoClipboard(texto: string): Promise<boolean> {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(texto);
        return true;
      } catch {
        // Fallback abaixo caso a permissão do clipboard falhe
      }
    }

    if (typeof document !== 'undefined' && typeof document.execCommand === 'function') {
      const textarea = document.createElement('textarea');
      textarea.value = texto;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        return document.execCommand('copy');
      } finally {
        document.body.removeChild(textarea);
      }
    }

    return false;
  }
}
