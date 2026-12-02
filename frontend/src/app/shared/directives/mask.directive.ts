import { Directive, ElementRef, HostListener, Input, inject } from '@angular/core';
import { NgControl } from '@angular/forms';

@Directive({
  selector: '[appMask]',
  standalone: true
})
export class MaskDirective {
  @Input('appMask') maskType: 'cnpj' | 'cpf' | 'cep' | 'telefone' | string = '';

  private readonly el = inject(ElementRef<HTMLInputElement>);
  private readonly ngControl = inject(NgControl, { optional: true });

  @HostListener('input')
  onInput(): void {
    const input = this.el.nativeElement;
    let value = input.value;

    if (this.maskType === 'cnpj') {
      value = this.applyCnpjMask(value);
    } else if (this.maskType === 'cpf') {
      value = this.applyCpfMask(value);
    } else if (this.maskType === 'cep') {
      value = this.applyCepMask(value);
    } else if (this.maskType === 'telefone') {
      value = this.applyTelefoneMask(value);
    }

    input.value = value;
    if (this.ngControl && this.ngControl.control) {
      this.ngControl.control.setValue(value, { emitEvent: false });
    }
  }

  private applyCpfMask(value: string): string {
    const raw = value.replace(/\D/g, '').substring(0, 11);
    if (!raw) return '';
    if (raw.length <= 3) return raw;
    if (raw.length <= 6) return `${raw.substring(0, 3)}.${raw.substring(3)}`;
    if (raw.length <= 9) return `${raw.substring(0, 3)}.${raw.substring(3, 6)}.${raw.substring(6)}`;
    return `${raw.substring(0, 3)}.${raw.substring(3, 6)}.${raw.substring(6, 9)}-${raw.substring(9, 11)}`;
  }

  private applyCepMask(value: string): string {
    const raw = value.replace(/\D/g, '').substring(0, 8);
    if (!raw) return '';
    if (raw.length <= 5) return raw;
    return `${raw.substring(0, 5)}-${raw.substring(5, 8)}`;
  }

  private applyCnpjMask(value: string): string {
    const raw = value.replace(/\D/g, '').substring(0, 14);
    if (!raw) return '';
    if (raw.length <= 2) return raw;
    if (raw.length <= 5) return `${raw.substring(0, 2)}.${raw.substring(2)}`;
    if (raw.length <= 8) return `${raw.substring(0, 2)}.${raw.substring(2, 5)}.${raw.substring(5)}`;
    if (raw.length <= 12) return `${raw.substring(0, 2)}.${raw.substring(2, 5)}.${raw.substring(5, 8)}/${raw.substring(8)}`;
    return `${raw.substring(0, 2)}.${raw.substring(2, 5)}.${raw.substring(5, 8)}/${raw.substring(8, 12)}-${raw.substring(12, 14)}`;
  }

  private applyTelefoneMask(value: string): string {
    const raw = value.replace(/\D/g, '').substring(0, 11);
    if (!raw) return '';
    if (raw.length <= 2) return `(${raw}`;
    if (raw.length <= 6) return `(${raw.substring(0, 2)}) ${raw.substring(2)}`;
    if (raw.length <= 10) {
      // Formato fixo: (XX) XXXX-XXXX
      return `(${raw.substring(0, 2)}) ${raw.substring(2, 6)}-${raw.substring(6)}`;
    }
    // Formato celular: (XX) XXXXX-XXXX
    return `(${raw.substring(0, 2)}) ${raw.substring(2, 7)}-${raw.substring(7, 11)}`;
  }
}
