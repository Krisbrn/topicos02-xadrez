import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { JogoImageEditorComponent } from './jogo-image-editor.component';
import { JogoImagePreviewState } from '../../../../shared/utils/image-crop.utils';

describe('JogoImageEditorComponent', () => {
  let component: JogoImageEditorComponent;
  let fixture: ComponentFixture<JogoImageEditorComponent>;

  beforeEach(async () => {
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-jogo-image');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});

    await TestBed.configureTestingModule({
      imports: [JogoImageEditorComponent],
      providers: [provideAnimationsAsync()]
    }).compileComponents();

    fixture = TestBed.createComponent(JogoImageEditorComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('deve aceitar imagem válida, emitir preview e marcar upload como necessário', () => {
    let lastPreview: JogoImagePreviewState | null = null;
    component.previewChange.subscribe((state) => (lastPreview = state));

    const file = new File([new Uint8Array([1, 2, 3])], 'xadrez.webp', { type: 'image/webp' });
    component.processFile(file);
    fixture.detectChanges();

    expect(component.errorMessage()).toBeNull();
    expect(component.selectedFile()).toBe(file);
    expect(component.displayUrl()).toBe('blob:mock-jogo-image');
    expect(component.needsImageUpload()).toBe(true);
    expect(lastPreview).not.toBeNull();
    expect(lastPreview!.imageUrl).toBe('blob:mock-jogo-image');
  });

  it('deve rejeitar arquivo com MIME inválido', () => {
    const invalid = new File([new Uint8Array([1, 2, 3])], 'arquivo.pdf', {
      type: 'application/pdf'
    });
    component.processFile(invalid);

    expect(component.errorMessage()).toContain('Formato não suportado');
    expect(component.selectedFile()).toBeNull();
    expect(component.needsImageUpload()).toBe(false);
  });

  it('deve aplicar alinhamento rápido 3x3, ajustar zoom e resetar enquadramento', () => {
    const file = new File([new Uint8Array([1, 2, 3])], 'foto.png', { type: 'image/png' });
    component.processFile(file);
    fixture.detectChanges();

    const topLeft = component.alignmentPresets[0];
    component.aplicarAlinhamento(topLeft);
    expect(component.cropState().focalX).toBe(0);
    expect(component.cropState().focalY).toBe(0);
    expect(component.isPresetActive(topLeft)).toBe(true);

    component.definirZoom(2);
    expect(component.zoomPercent()).toBe(200);
    expect(component.isDefaultCrop()).toBe(false);

    component.resetarEnquadramento();
    expect(component.cropState()).toEqual({ focalX: 0.5, focalY: 0.5, zoom: 1 });
    expect(component.isDefaultCrop()).toBe(true);
  });

  it('em modo edição, só exige upload se a imagem existente tiver enquadramento alterado', () => {
    fixture.componentRef.setInput('existingImageUrl', '/cliente/jogo-xadrez/5/imagem');
    fixture.detectChanges();

    expect(component.displayUrl()).toContain('/api/cliente/jogo-xadrez/5/imagem');
    expect(component.needsImageUpload()).toBe(false);

    component.definirZoom(1.5);
    expect(component.hasEditedExistingCrop()).toBe(true);
    expect(component.needsImageUpload()).toBe(true);

    component.resetarEnquadramento();
    expect(component.hasEditedExistingCrop()).toBe(false);
    expect(component.needsImageUpload()).toBe(false);
  });

  it('deve marcar imagem existente para remoção e permitir desfazer', () => {
    const removeSpy = vi.fn();
    component.removeChanged.subscribe(removeSpy);

    fixture.componentRef.setInput('existingImageUrl', '/cliente/jogo-xadrez/5/imagem');
    fixture.detectChanges();

    component.removerImagem();
    expect(component.markedForRemoval()).toBe(true);
    expect(component.displayUrl()).toBeNull();
    expect(removeSpy).toHaveBeenLastCalledWith(true);

    component.desfazerRemocao();
    expect(component.markedForRemoval()).toBe(false);
    expect(component.displayUrl()).toContain('/api/cliente/jogo-xadrez/5/imagem');
    expect(removeSpy).toHaveBeenLastCalledWith(false);
  });
});
