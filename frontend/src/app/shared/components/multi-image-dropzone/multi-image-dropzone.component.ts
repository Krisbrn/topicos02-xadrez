import {
  Component,
  EventEmitter,
  Input,
  OnChanges,
  OnDestroy,
  Output,
  SimpleChanges,
  computed,
  signal
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import {
  ALLOWED_IMAGE_ACCEPT,
  formatFileSize,
  resolveImageUrl,
  validateImageFile
} from '../../utils/image-url.utils';
import { AvaliacaoImagemDTO } from '../../../core/models/avaliacao.model';

interface LocalImagePreview {
  id: string;
  file: File;
  objectUrl: string;
}

interface ExistingImagePreview {
  id: number;
  url: string;
  tamanhoBytes: number;
}

export interface MultiImageChangeEvent {
  newFiles: File[];
  removedExistingIds: number[];
}

@Component({
  selector: 'app-multi-image-dropzone',
  standalone: true,
  imports: [CommonModule, MatButtonModule, MatIconModule],
  template: `
    <div class="multi-upload-section">
      <div class="upload-header">
        <span class="upload-label">{{ label }}</span>
        <span class="upload-meta">
          {{ totalCount() }}/{{ maxFiles }} fotos • JPEG, PNG ou WEBP (máx. 5 MB cada)
        </span>
      </div>

      <div
        class="dropzone"
        [class.drag-over]="isDragOver()"
        [class.disabled]="disabled || remainingSlots() <= 0"
        [class.has-error]="errors().length > 0"
        role="button"
        tabindex="0"
        [attr.aria-label]="label"
        (click)="onZoneClick(fileInput)"
        (keydown.enter)="onZoneClick(fileInput)"
        (keydown.space)="$event.preventDefault(); onZoneClick(fileInput)"
        (dragover)="onDragOver($event)"
        (dragleave)="onDragLeave($event)"
        (drop)="onDrop($event)"
      >
        <input
          #fileInput
          type="file"
          class="hidden-input"
          [accept]="accept"
          multiple
          [disabled]="disabled || remainingSlots() <= 0"
          (change)="onFileInputChange($event)"
        />

        <mat-icon class="dropzone-icon">
          {{ isDragOver() ? 'cloud_download' : 'add_photo_alternate' }}
        </mat-icon>

        @if (remainingSlots() > 0) {
          <p class="dropzone-title">
            {{ isDragOver() ? 'Solte as imagens aqui' : 'Arraste e solte suas fotos aqui' }}
          </p>
          <p class="dropzone-sub">
            ou clique para selecionar do seu dispositivo (restam {{ remainingSlots() }} vaga(s))
          </p>
          <button
            mat-stroked-button
            color="primary"
            type="button"
            [disabled]="disabled"
            (click)="$event.stopPropagation(); fileInput.click()"
          >
            <mat-icon matButtonIcon>upload_file</mat-icon>
            <span>Selecionar fotos</span>
          </button>
        } @else {
          <p class="dropzone-title">Limite máximo de {{ maxFiles }} fotos atingido</p>
          <p class="dropzone-sub">Remova alguma imagem abaixo para adicionar outra.</p>
        }
      </div>

      @if (errors().length > 0) {
        <div class="upload-errors" role="alert">
          @for (err of errors(); track err) {
            <div class="error-line">
              <mat-icon>error_outline</mat-icon>
              <span>{{ err }}</span>
            </div>
          }
        </div>
      }

      @if (activeExistingImages().length > 0 || localPreviews().length > 0) {
        <div class="preview-grid">
          @for (img of activeExistingImages(); track img.id) {
            <div class="preview-card">
              <img [src]="img.url" alt="Foto enviada da avaliação" class="preview-thumb" />
              <div class="preview-footer">
                <span class="preview-name">Foto salva</span>
                <span class="preview-size">{{ formatSize(img.tamanhoBytes) }}</span>
              </div>
              <button
                type="button"
                class="remove-btn"
                [disabled]="disabled"
                aria-label="Remover foto salva"
                (click)="removeExisting(img.id)"
              >
                <mat-icon>close</mat-icon>
              </button>
            </div>
          }

          @for (item of localPreviews(); track item.id) {
            <div class="preview-card is-new">
              <img [src]="item.objectUrl" [alt]="item.file.name" class="preview-thumb" />
              <div class="preview-footer">
                <span class="preview-name" [title]="item.file.name">{{ item.file.name }}</span>
                <span class="preview-size">{{ formatSize(item.file.size) }}</span>
              </div>
              <button
                type="button"
                class="remove-btn"
                [disabled]="disabled"
                [attr.aria-label]="'Remover ' + item.file.name"
                (click)="removeLocal(item.id)"
              >
                <mat-icon>close</mat-icon>
              </button>
            </div>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    .multi-upload-section {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .upload-header {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      flex-wrap: wrap;
      gap: 6px;
    }

    .upload-label {
      font-size: 0.9rem;
      font-weight: 600;
      color: #1e293b;
    }

    .upload-meta {
      font-size: 0.78rem;
      color: #64748b;
    }

    .hidden-input {
      display: none;
    }

    .dropzone {
      border: 2px dashed #cbd5e1;
      border-radius: 12px;
      background-color: #f8fafc;
      padding: 20px 16px;
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      gap: 6px;
      cursor: pointer;
      transition: border-color 0.18s ease, background-color 0.18s ease;
    }

    .dropzone:hover:not(.disabled) {
      border-color: #0284c7;
      background-color: #f0f9ff;
    }

    .dropzone.drag-over {
      border-color: #0284c7;
      background-color: #e0f2fe;
    }

    .dropzone.disabled {
      cursor: default;
      opacity: 0.72;
      background-color: #f1f5f9;
    }

    .dropzone.has-error {
      border-color: #dc2626;
      background-color: #fef2f2;
    }

    .dropzone-icon {
      font-size: 36px;
      width: 36px;
      height: 36px;
      color: #0284c7;
    }

    .dropzone-title {
      margin: 0;
      font-size: 0.94rem;
      font-weight: 600;
      color: #1e293b;
    }

    .dropzone-sub {
      margin: 0 0 6px 0;
      font-size: 0.8rem;
      color: #64748b;
    }

    .upload-errors {
      display: flex;
      flex-direction: column;
      gap: 4px;
      padding: 8px 12px;
      border-radius: 8px;
      background-color: #fef2f2;
      border: 1px solid #fecaca;
    }

    .error-line {
      display: flex;
      align-items: center;
      gap: 6px;
      color: #b91c1c;
      font-size: 0.82rem;
    }

    .error-line mat-icon {
      font-size: 16px;
      width: 16px;
      height: 16px;
      flex-shrink: 0;
    }

    .preview-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(112px, 1fr));
      gap: 10px;
      margin-top: 4px;
    }

    .preview-card {
      position: relative;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      overflow: hidden;
      background: #ffffff;
      display: flex;
      flex-direction: column;
    }

    .preview-card.is-new {
      border-color: #93c5fd;
    }

    .preview-thumb {
      width: 100%;
      height: 92px;
      object-fit: cover;
      background-color: #f1f5f9;
      display: block;
    }

    .preview-footer {
      padding: 6px 8px;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .preview-name {
      font-size: 0.74rem;
      font-weight: 600;
      color: #334155;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .preview-size {
      font-size: 0.7rem;
      color: #64748b;
    }

    .remove-btn {
      position: absolute;
      top: 4px;
      right: 4px;
      width: 28px;
      height: 28px;
      border-radius: 50%;
      border: none;
      background: rgba(15, 23, 42, 0.78);
      color: #ffffff;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      padding: 0;
      transition: background-color 0.15s ease;
    }

    .remove-btn::after {
      content: '';
      position: absolute;
      inset: -8px;
    }

    .remove-btn:hover:not(:disabled) {
      background: #dc2626;
    }

    .remove-btn mat-icon {
      font-size: 16px;
      width: 16px;
      height: 16px;
    }
  `]
})
export class MultiImageDropzoneComponent implements OnChanges, OnDestroy {
  @Input() label = 'Fotos do produto (opcional)';
  @Input() maxFiles = 5;
  @Input() disabled = false;
  @Input() existingImages: AvaliacaoImagemDTO[] = [];

  @Output() imagesChange = new EventEmitter<MultiImageChangeEvent>();

  readonly accept = ALLOWED_IMAGE_ACCEPT;

  private readonly allExisting = signal<ExistingImagePreview[]>([]);
  private readonly removedExistingIds = signal<number[]>([]);
  readonly localPreviews = signal<LocalImagePreview[]>([]);
  readonly isDragOver = signal<boolean>(false);
  readonly errors = signal<string[]>([]);

  readonly activeExistingImages = computed(() => {
    const removed = new Set(this.removedExistingIds());
    return this.allExisting().filter((img) => !removed.has(img.id));
  });

  readonly totalCount = computed(
    () => this.activeExistingImages().length + this.localPreviews().length
  );

  readonly remainingSlots = computed(() => Math.max(0, this.maxFiles - this.totalCount()));

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['existingImages']) {
      const mapped: ExistingImagePreview[] = (this.existingImages ?? [])
        .map((img) => ({
          id: img.id,
          url: resolveImageUrl(img.url) ?? '',
          tamanhoBytes: img.tamanhoBytes
        }))
        .filter((img) => !!img.url);
      this.allExisting.set(mapped);
    }
  }

  ngOnDestroy(): void {
    for (const item of this.localPreviews()) {
      URL.revokeObjectURL(item.objectUrl);
    }
  }

  onZoneClick(input: HTMLInputElement): void {
    if (!this.disabled && this.remainingSlots() > 0) {
      input.click();
    }
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    if (!this.disabled && this.remainingSlots() > 0) {
      this.isDragOver.set(true);
    }
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragOver.set(false);
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragOver.set(false);
    if (this.disabled || this.remainingSlots() <= 0) {
      return;
    }
    const files = event.dataTransfer?.files;
    if (files && files.length > 0) {
      this.addFiles(Array.from(files));
    }
  }

  onFileInputChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = input.files ? Array.from(input.files) : [];
    if (files.length > 0) {
      this.addFiles(files);
    }
    input.value = '';
  }

  addFiles(files: File[]): void {
    const newErrors: string[] = [];
    const current = [...this.localPreviews()];
    let slots = this.remainingSlots();

    for (const file of files) {
      if (slots <= 0) {
        newErrors.push(`Limite máximo de ${this.maxFiles} fotos atingido.`);
        break;
      }

      const validationError = validateImageFile(file);
      if (validationError) {
        newErrors.push(`${file.name}: ${validationError}`);
        continue;
      }

      const isDuplicate = current.some(
        (existing) =>
          existing.file.name === file.name &&
          existing.file.size === file.size &&
          existing.file.lastModified === file.lastModified
      );
      if (isDuplicate) {
        newErrors.push(`${file.name}: arquivo já selecionado.`);
        continue;
      }

      current.push({
        id: `${file.name}-${file.size}-${Date.now()}-${Math.random()}`,
        file,
        objectUrl: URL.createObjectURL(file)
      });
      slots--;
    }

    this.errors.set(newErrors);
    this.localPreviews.set(current);
    this.emitChange();
  }

  removeLocal(id: string): void {
    if (this.disabled) {
      return;
    }
    const target = this.localPreviews().find((p) => p.id === id);
    if (target) {
      URL.revokeObjectURL(target.objectUrl);
    }
    this.localPreviews.set(this.localPreviews().filter((p) => p.id !== id));
    this.errors.set([]);
    this.emitChange();
  }

  removeExisting(id: number): void {
    if (this.disabled) {
      return;
    }
    const current = this.removedExistingIds();
    if (!current.includes(id)) {
      this.removedExistingIds.set([...current, id]);
    }
    this.errors.set([]);
    this.emitChange();
  }

  formatSize(bytes: number): string {
    return formatFileSize(bytes);
  }

  private emitChange(): void {
    this.imagesChange.emit({
      newFiles: this.localPreviews().map((p) => p.file),
      removedExistingIds: [...this.removedExistingIds()]
    });
  }
}
