import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { MatSnackBar } from '@angular/material/snack-bar';
import { vi } from 'vitest';

import { HeroCouponsComponent } from './hero-coupons.component';
import { CUPONS_DESTAQUE } from '../../../core/config/cupons-destaque.config';

describe('HeroCouponsComponent', () => {
  let fixture: ComponentFixture<HeroCouponsComponent>;
  let component: HeroCouponsComponent;
  let snackBarOpenSpy: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    snackBarOpenSpy = vi.fn();

    await TestBed.configureTestingModule({
      imports: [HeroCouponsComponent],
      providers: [provideAnimationsAsync()]
    })
      .overrideProvider(MatSnackBar, { useValue: { open: snackBarOpenSpy } })
      .compileComponents();

    fixture = TestBed.createComponent(HeroCouponsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('deve renderizar todos os cupons promocionais em destaque com código e validade formatada', () => {
    const tickets = fixture.nativeElement.querySelectorAll('.coupon-ticket');
    expect(tickets.length).toBe(CUPONS_DESTAQUE.length);

    const text = fixture.nativeElement.textContent;
    expect(text).toContain('DESC_PERC_20');
    expect(text).toContain('20% OFF');
    expect(text).toContain('DESC_FIXO_50');
    expect(text).toContain('R$ 50 OFF');
    expect(text).toContain('CUPOM_FRETE');
    expect(text).toContain('FRETE GRÁTIS');
    expect(text).toContain('Até 31/12/2026');
  });

  it('deve copiar o código do cupom para a área de transferência e exibir confirmação', async () => {
    const writeTextSpy = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: writeTextSpy },
      configurable: true
    });

    await component.copiarCupom(CUPONS_DESTAQUE[0]);
    fixture.detectChanges();

    expect(writeTextSpy).toHaveBeenCalledWith('DESC_PERC_20');
    expect(component.copiedCode()).toBe('DESC_PERC_20');
    expect(snackBarOpenSpy).toHaveBeenCalledTimes(1);
    expect(snackBarOpenSpy.mock.calls[0][0]).toContain('DESC_PERC_20');
  });
});
