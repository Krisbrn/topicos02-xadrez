import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { vi } from 'vitest';
import { ConfirmDialogComponent, ConfirmDialogData } from './confirm-dialog.component';

describe('ConfirmDialogComponent', () => {
  function setup(data: ConfirmDialogData) {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [ConfirmDialogComponent],
      providers: [
        { provide: MatDialogRef, useValue: { close: vi.fn() } },
        { provide: MAT_DIALOG_DATA, useValue: data }
      ]
    });

    const fixture = TestBed.createComponent(ConfirmDialogComponent);
    fixture.detectChanges();
    return fixture;
  }

  it('deve usar cor warn por padrão para ações destrutivas com matButtonIcon', () => {
    const fixture = setup({
      titulo: 'Remover privilégio de Admin',
      mensagem: 'Deseja revogar o acesso de administrador?',
      botaoConfirmar: 'Revogar'
    });

    const el: HTMLElement = fixture.nativeElement;
    const confirmBtn = el.querySelector('button[mat-flat-button]');
    const btnIcon = confirmBtn?.querySelector('mat-icon');
    const titleIcon = el.querySelector('h2[mat-dialog-title] mat-icon');

    expect(fixture.componentInstance.cor).toBe('warn');
    expect(confirmBtn?.classList.contains('mat-warn')).toBe(true);
    expect(titleIcon?.classList.contains('mat-warn')).toBe(true);
    expect(btnIcon?.hasAttribute('matButtonIcon')).toBe(true);
    expect(confirmBtn?.textContent).toContain('Revogar');
  });

  it('deve suportar cor primary parametrizável via MAT_DIALOG_DATA', () => {
    const fixture = setup({
      titulo: 'Promover para Administrador',
      mensagem: 'Deseja conceder privilégios de administrador?',
      botaoConfirmar: 'Promover',
      cor: 'primary'
    });

    const el: HTMLElement = fixture.nativeElement;
    const confirmBtn = el.querySelector('button[mat-flat-button]');
    const titleIcon = el.querySelector('h2[mat-dialog-title] mat-icon');

    expect(fixture.componentInstance.cor).toBe('primary');
    expect(confirmBtn?.classList.contains('mat-warn')).toBe(false);
    expect(titleIcon?.classList.contains('mat-primary')).toBe(true);
    expect(fixture.componentInstance.iconeConfirmar).toBe('check_circle');
  });
});
