import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { MultiImageDropzoneComponent } from './multi-image-dropzone.component';

describe('MultiImageDropzoneComponent', () => {
  let fixture: ComponentFixture<MultiImageDropzoneComponent>;
  let component: MultiImageDropzoneComponent;

  beforeEach(async () => {
    vi.stubGlobal('URL', {
      createObjectURL: vi.fn(() => 'blob:mock-preview'),
      revokeObjectURL: vi.fn()
    });

    await TestBed.configureTestingModule({
      imports: [MultiImageDropzoneComponent]
    }).compileComponents();

    fixture = TestBed.createComponent(MultiImageDropzoneComponent);
    component = fixture.componentInstance;
    component.maxFiles = 2;
    fixture.detectChanges();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('deve aceitar arquivos válidos, gerar preview e emitir evento de mudança', () => {
    const spy = vi.spyOn(component.imagesChange, 'emit');
    const file = new File([new Uint8Array([1, 2, 3])], 'foto1.png', { type: 'image/png' });

    component.addFiles([file]);
    fixture.detectChanges();

    expect(component.localPreviews().length).toBe(1);
    expect(component.errors().length).toBe(0);
    expect(spy).toHaveBeenCalledWith({ newFiles: [file], removedExistingIds: [] });
  });

  it('deve rejeitar arquivo com formato inválido e respeitar limite máximo', () => {
    const f1 = new File([new Uint8Array([1])], 'a.jpg', { type: 'image/jpeg' });
    const f2 = new File([new Uint8Array([2])], 'b.webp', { type: 'image/webp' });
    const f3 = new File([new Uint8Array([3])], 'c.png', { type: 'image/png' });
    const invalid = new File([new Uint8Array([4])], 'doc.pdf', { type: 'application/pdf' });

    component.addFiles([invalid, f1, f2, f3]);

    expect(component.localPreviews().length).toBe(2);
    expect(component.errors().length).toBe(2);
  });

  it('deve remover preview local e revogar ObjectURL', () => {
    const file = new File([new Uint8Array([1, 2])], 'foto.png', { type: 'image/png' });
    component.addFiles([file]);
    const previewId = component.localPreviews()[0].id;

    component.removeLocal(previewId);

    expect(component.localPreviews().length).toBe(0);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:mock-preview');
  });
});
