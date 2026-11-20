import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ImageUploadComponent } from './image-upload.component';

describe('ImageUploadComponent', () => {
  let component: ImageUploadComponent;
  let fixture: ComponentFixture<ImageUploadComponent>;

  beforeEach(async () => {
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-preview-url');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});

    await TestBed.configureTestingModule({
      imports: [ImageUploadComponent],
      providers: [provideAnimationsAsync()]
    }).compileComponents();

    fixture = TestBed.createComponent(ImageUploadComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('deve emitir arquivo válido e exibir preview local', () => {
    const fileSpy = vi.fn();
    component.fileSelected.subscribe(fileSpy);

    const file = new File([new Uint8Array([1, 2, 3])], 'tabuleiro.webp', { type: 'image/webp' });
    component.processFile(file);

    expect(component.errorMessage).toBeNull();
    expect(component.selectedFile).toBe(file);
    expect(component.displayUrl).toBe('blob:mock-preview-url');
    expect(fileSpy).toHaveBeenCalledWith(file);
  });

  it('deve exibir erro ao selecionar arquivo com tipo MIME inválido', () => {
    const fileSpy = vi.fn();
    component.fileSelected.subscribe(fileSpy);

    const invalid = new File([new Uint8Array([1, 2, 3])], 'doc.txt', { type: 'text/plain' });
    component.processFile(invalid);

    expect(component.errorMessage).toContain('Formato não suportado');
    expect(component.selectedFile).toBeNull();
    expect(fileSpy).not.toHaveBeenCalled();
  });

  it('deve marcar imagem existente para remoção e permitir desfazer', () => {
    const removeSpy = vi.fn();
    component.removeChanged.subscribe(removeSpy);

    fixture.componentRef.setInput('existingImageUrl', '/cliente/jogo-xadrez/1/imagem');
    fixture.detectChanges();

    expect(component.displayUrl).toContain('/api/cliente/jogo-xadrez/1/imagem');

    component.removerImagem();
    expect(component.markedForRemoval).toBe(true);
    expect(component.displayUrl).toBeNull();
    expect(removeSpy).toHaveBeenLastCalledWith(true);

    component.desfazerRemocao();
    expect(component.markedForRemoval).toBe(false);
    expect(component.displayUrl).toContain('/api/cliente/jogo-xadrez/1/imagem');
    expect(removeSpy).toHaveBeenLastCalledWith(false);
  });
});
