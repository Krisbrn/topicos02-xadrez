import {
  Component,
  ElementRef,
  OnDestroy,
  computed,
  effect,
  input,
  output,
  signal,
  viewChild
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSliderModule } from '@angular/material/slider';
import { MatTooltipModule } from '@angular/material/tooltip';

import {
  ALLOWED_IMAGE_ACCEPT,
  formatFileSize,
  resolveImageUrl,
  validateImageFile
} from '../../../../shared/utils/image-url.utils';
import {
  ImageCropState,
  ImageNaturalDimensions,
  JogoImagePreviewState,
  MAX_CROP_ZOOM,
  MIN_CROP_ZOOM,
  PRODUCT_CARD_ASPECT_RATIO,
  applyDragDelta,
  calculateCropCssPosition,
  clamp,
  createDefaultCropState,
  isDefaultCropState,
  renderCroppedImageFile
} from '../../../../shared/utils/image-crop.utils';

export interface AlignmentPreset {
  id: string;
  label: string;
  focalX: number;
  focalY: number;
}

const ALIGNMENT_PRESETS: readonly AlignmentPreset[] = [
  { id: 'tl', label: 'Alinhar ao topo esquerdo', focalX: 0, focalY: 0 },
  { id: 'tc', label: 'Alinhar ao topo central', focalX: 0.5, focalY: 0 },
  { id: 'tr', label: 'Alinhar ao topo direito', focalX: 1, focalY: 0 },
  { id: 'cl', label: 'Alinhar ao centro esquerdo', focalX: 0, focalY: 0.5 },
  { id: 'cc', label: 'Centralizar imagem', focalX: 0.5, focalY: 0.5 },
  { id: 'cr', label: 'Alinhar ao centro direito', focalX: 1, focalY: 0.5 },
  { id: 'bl', label: 'Alinhar à base esquerda', focalX: 0, focalY: 1 },
  { id: 'bc', label: 'Alinhar à base central', focalX: 0.5, focalY: 1 },
  { id: 'br', label: 'Alinhar à base direita', focalX: 1, focalY: 1 }
];

@Component({
  selector: 'app-jogo-image-editor',
  standalone: true,
  imports: [
    CommonModule,
    MatButtonModule,
    MatIconModule,
    MatSliderModule,
    MatTooltipModule
  ],
  templateUrl: './jogo-image-editor.component.html',
  styleUrls: ['./jogo-image-editor.component.css']
})
export class JogoImageEditorComponent implements OnDestroy {
  readonly label = input<string>('Imagem Principal do Jogo');
  readonly existingImageUrl = input<string | null | undefined>(null);
  readonly disabled = input<boolean>(false);

  readonly previewChange = output<JogoImagePreviewState>();
  readonly removeChanged = output<boolean>();

  private readonly stageRef = viewChild<ElementRef<HTMLDivElement>>('cropStage');
  private readonly imageRef = viewChild<ElementRef<HTMLImageElement>>('cropImage');

  readonly accept = ALLOWED_IMAGE_ACCEPT;
  readonly minZoom = MIN_CROP_ZOOM;
  readonly maxZoom = MAX_CROP_ZOOM;
  readonly alignmentPresets = ALIGNMENT_PRESETS;

  readonly selectedFile = signal<File | null>(null);
  readonly markedForRemoval = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly isDragOver = signal(false);
  readonly isDragging = signal(false);
  readonly cropState = signal<ImageCropState>(createDefaultCropState());
  readonly naturalDimensions = signal<ImageNaturalDimensions | null>(null);
  readonly hasEditedExistingCrop = signal(false);

  private readonly objectUrl = signal<string | null>(null);
  private readonly resolvedExistingUrl = signal<string | null>(null);
  private readonly imageFailedToLoad = signal(false);

  private activePointerId: number | null = null;
  private dragStartX = 0;
  private dragStartY = 0;
  private dragStartCrop: ImageCropState = createDefaultCropState();

  readonly displayUrl = computed<string | null>(() => {
    const local = this.objectUrl();
    if (local) {
      return local;
    }
    if (!this.markedForRemoval() && !this.imageFailedToLoad()) {
      return this.resolvedExistingUrl();
    }
    return null;
  });

  readonly cropCss = computed(() => {
    const dims = this.naturalDimensions();
    if (!dims) {
      return null;
    }
    return calculateCropCssPosition(dims, this.cropState(), PRODUCT_CARD_ASPECT_RATIO);
  });

  readonly canPan = computed(() => {
    const css = this.cropCss();
    return Boolean(css?.canPanX || css?.canPanY);
  });

  readonly zoomPercent = computed(() => Math.round(this.cropState().zoom * 100));

  readonly isDefaultCrop = computed(() => isDefaultCropState(this.cropState()));

  constructor() {
    effect(() => {
      const existing = this.existingImageUrl();
      this.imageFailedToLoad.set(false);
      this.resolvedExistingUrl.set(resolveImageUrl(existing, Date.now()));
      if (!this.selectedFile()) {
        this.naturalDimensions.set(null);
        this.cropState.set(createDefaultCropState());
        this.hasEditedExistingCrop.set(false);
      }
    });

    effect(() => {
      this.previewChange.emit({
        imageUrl: this.displayUrl(),
        naturalDimensions: this.naturalDimensions(),
        cropState: this.cropState(),
        markedForRemoval: this.markedForRemoval()
      });
    });
  }

  ngOnDestroy(): void {
    this.revokeObjectUrl();
  }

  needsImageUpload(): boolean {
    if (this.selectedFile()) {
      return true;
    }
    return this.hasEditedExistingCrop() && !this.markedForRemoval() && Boolean(this.displayUrl());
  }

  async exportCroppedFile(): Promise<File | null> {
    if (!this.needsImageUpload()) {
      return null;
    }

    const imageElement = this.imageRef()?.nativeElement;
    if (!imageElement || !imageElement.naturalWidth || !imageElement.naturalHeight) {
      const fallbackFile = this.selectedFile();
      if (fallbackFile) {
        return fallbackFile;
      }
      throw new Error('Aguarde o carregamento completo da imagem antes de salvar.');
    }

    const file = this.selectedFile();
    return renderCroppedImageFile(imageElement, this.cropState(), {
      fileName: file?.name ?? 'jogo-xadrez',
      mimeType: file?.type || 'image/webp',
      aspectRatio: PRODUCT_CARD_ASPECT_RATIO
    });
  }

  onFileInputChange(event: Event): void {
    const inputEl = event.target as HTMLInputElement;
    const file = inputEl.files?.[0] ?? null;
    if (file) {
      this.processFile(file);
    }
    inputEl.value = '';
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    if (!this.disabled()) {
      this.isDragOver.set(true);
    }
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    this.isDragOver.set(false);
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.isDragOver.set(false);
    if (this.disabled()) {
      return;
    }
    const file = event.dataTransfer?.files?.[0] ?? null;
    if (file) {
      this.processFile(file);
    }
  }

  processFile(file: File): void {
    const validationError = validateImageFile(file);
    if (validationError) {
      this.errorMessage.set(validationError);
      return;
    }

    this.errorMessage.set(null);
    this.revokeObjectUrl();
    this.selectedFile.set(file);
    this.markedForRemoval.set(false);
    this.imageFailedToLoad.set(false);
    this.naturalDimensions.set(null);
    this.cropState.set(createDefaultCropState());
    this.hasEditedExistingCrop.set(false);
    this.objectUrl.set(URL.createObjectURL(file));

    this.removeChanged.emit(false);
  }

  onImageLoaded(event: Event): void {
    const img = event.target as HTMLImageElement;
    if (img.naturalWidth > 0 && img.naturalHeight > 0) {
      this.naturalDimensions.set({
        width: img.naturalWidth,
        height: img.naturalHeight
      });
    }
  }

  onImageLoadError(): void {
    if (!this.objectUrl()) {
      this.imageFailedToLoad.set(true);
    }
  }

  aplicarAlinhamento(preset: AlignmentPreset): void {
    if (this.disabled()) {
      return;
    }
    this.updateCropState({
      ...this.cropState(),
      focalX: preset.focalX,
      focalY: preset.focalY
    });
  }

  isPresetActive(preset: AlignmentPreset): boolean {
    const current = this.cropState();
    return (
      Math.abs(current.focalX - preset.focalX) <= 0.02 &&
      Math.abs(current.focalY - preset.focalY) <= 0.02
    );
  }

  definirZoom(zoom: number): void {
    if (this.disabled()) {
      return;
    }
    this.updateCropState({
      ...this.cropState(),
      zoom: clamp(Number(zoom), MIN_CROP_ZOOM, MAX_CROP_ZOOM)
    });
  }

  ajustarZoom(delta: number): void {
    const next = Math.round((this.cropState().zoom + delta) * 100) / 100;
    this.definirZoom(next);
  }

  resetarEnquadramento(): void {
    if (this.disabled()) {
      return;
    }
    this.cropState.set(createDefaultCropState());
    if (!this.selectedFile()) {
      this.hasEditedExistingCrop.set(false);
    }
  }

  onPointerDown(event: PointerEvent): void {
    if (this.disabled() || !this.naturalDimensions() || !this.canPan()) {
      return;
    }
    const stage = this.stageRef()?.nativeElement;
    if (!stage) {
      return;
    }

    event.preventDefault();
    this.activePointerId = event.pointerId;
    this.dragStartX = event.clientX;
    this.dragStartY = event.clientY;
    this.dragStartCrop = this.cropState();
    this.isDragging.set(true);
    stage.setPointerCapture?.(event.pointerId);
  }

  onPointerMove(event: PointerEvent): void {
    if (!this.isDragging() || this.activePointerId !== event.pointerId) {
      return;
    }
    const dims = this.naturalDimensions();
    const stage = this.stageRef()?.nativeElement;
    if (!dims || !stage) {
      return;
    }

    const rect = stage.getBoundingClientRect();
    const deltaX = event.clientX - this.dragStartX;
    const deltaY = event.clientY - this.dragStartY;

    const nextCrop = applyDragDelta(
      dims,
      this.dragStartCrop,
      deltaX,
      deltaY,
      rect.width,
      rect.height,
      PRODUCT_CARD_ASPECT_RATIO
    );
    this.updateCropState(nextCrop);
  }

  onPointerUp(event: PointerEvent): void {
    if (this.activePointerId !== event.pointerId) {
      return;
    }
    const stage = this.stageRef()?.nativeElement;
    stage?.releasePointerCapture?.(event.pointerId);
    this.activePointerId = null;
    this.isDragging.set(false);
  }

  onStageKeyDown(event: KeyboardEvent): void {
    if (this.disabled() || !this.displayUrl()) {
      return;
    }

    const step = event.shiftKey ? 0.01 : 0.05;
    const current = this.cropState();

    switch (event.key) {
      case 'ArrowLeft':
        event.preventDefault();
        this.updateCropState({ ...current, focalX: clamp(current.focalX - step, 0, 1) });
        break;
      case 'ArrowRight':
        event.preventDefault();
        this.updateCropState({ ...current, focalX: clamp(current.focalX + step, 0, 1) });
        break;
      case 'ArrowUp':
        event.preventDefault();
        this.updateCropState({ ...current, focalY: clamp(current.focalY - step, 0, 1) });
        break;
      case 'ArrowDown':
        event.preventDefault();
        this.updateCropState({ ...current, focalY: clamp(current.focalY + step, 0, 1) });
        break;
      case '+':
      case '=':
        event.preventDefault();
        this.ajustarZoom(0.1);
        break;
      case '-':
        event.preventDefault();
        this.ajustarZoom(-0.1);
        break;
      case '0':
        event.preventDefault();
        this.resetarEnquadramento();
        break;
      default:
        break;
    }
  }

  removerImagem(fileInput?: HTMLInputElement): void {
    if (fileInput) {
      fileInput.value = '';
    }
    this.errorMessage.set(null);
    this.revokeObjectUrl();

    const hadSelectedOnly = Boolean(this.selectedFile()) && !this.existingImageUrl();
    this.selectedFile.set(null);
    this.naturalDimensions.set(null);
    this.cropState.set(createDefaultCropState());
    this.hasEditedExistingCrop.set(false);

    const shouldMarkRemoved = Boolean(this.existingImageUrl()) && !hadSelectedOnly;
    this.markedForRemoval.set(shouldMarkRemoved);
    this.removeChanged.emit(shouldMarkRemoved);
  }

  desfazerRemocao(): void {
    this.markedForRemoval.set(false);
    this.imageFailedToLoad.set(false);
    this.cropState.set(createDefaultCropState());
    this.hasEditedExistingCrop.set(false);
    this.removeChanged.emit(false);
  }

  formatSize(bytes: number): string {
    return formatFileSize(bytes);
  }

  private updateCropState(next: ImageCropState): void {
    this.cropState.set(next);
    if (!this.selectedFile() && this.resolvedExistingUrl()) {
      this.hasEditedExistingCrop.set(!isDefaultCropState(next));
    }
  }

  private revokeObjectUrl(): void {
    const current = this.objectUrl();
    if (current) {
      URL.revokeObjectURL(current);
      this.objectUrl.set(null);
    }
  }
}
