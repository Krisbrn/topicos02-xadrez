import {
  Component,
  EventEmitter,
  Input,
  OnChanges,
  OnDestroy,
  Output,
  SimpleChanges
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

@Component({
  selector: 'app-image-upload',
  standalone: true,
  imports: [CommonModule, MatButtonModule, MatIconModule],
  template: `
    <div class="upload-section">
      <div class="upload-header">
        <span class="upload-label">{{ label }}</span>
        <span class="upload-hint">JPEG, PNG ou WEBP • máx. 5 MB</span>
      </div>

      <div
        class="dropzone"
        [class.drag-over]="isDragOver"
        [class.has-preview]="!!displayUrl"
        [class.has-error]="!!errorMessage"
        (dragover)="onDragOver($event)"
        (dragleave)="onDragLeave($event)"
        (drop)="onDrop($event)"
      >
        <input
          #fileInput
          type="file"
          class="hidden-input"
          [accept]="accept"
          (change)="onFileInputChange($event)"
        />

        @if (displayUrl) {
          <div class="preview-wrapper">
            <img
              [src]="displayUrl"
              [alt]="label"
              class="preview-image"
              (error)="onImageLoadError()"
            />
            <div class="preview-details">
              @if (selectedFile) {
                <span class="file-name">{{ selectedFile.name }}</span>
                <span class="file-meta">Nova imagem • {{ formatSize(selectedFile.size) }}</span>
              } @else {
                <span class="file-name">Imagem atual cadastrada</span>
                <span class="file-meta">Salva no servidor</span>
              }

              <div class="preview-actions">
                <button
                  mat-stroked-button
                  color="primary"
                  type="button"
                  (click)="fileInput.click()"
                  [disabled]="disabled"
                >
                  <mat-icon matButtonIcon>photo_camera</mat-icon>
                  <span>Trocar imagem</span>
                </button>

                <button
                  mat-stroked-button
                  color="warn"
                  type="button"
                  (click)="removerImagem(fileInput)"
                  [disabled]="disabled"
                >
                  <mat-icon matButtonIcon>delete_outline</mat-icon>
                  <span>Remover</span>
                </button>
              </div>
            </div>
          </div>
        } @else {
          <div class="empty-state" (click)="!disabled && fileInput.click()">
            <mat-icon class="empty-icon">add_photo_alternate</mat-icon>
            <p class="empty-title">
              @if (markedForRemoval) {
                Imagem marcada para remoção ao salvar
              } @else {
                Arraste uma imagem aqui ou clique para selecionar
              }
            </p>
            <div class="empty-actions">
              <button
                mat-stroked-button
                color="primary"
                type="button"
                (click)="$event.stopPropagation(); fileInput.click()"
                [disabled]="disabled"
              >
                <mat-icon matButtonIcon>upload_file</mat-icon>
                <span>Selecionar arquivo</span>
              </button>

              @if (markedForRemoval && existingImageUrl) {
                <button
                  mat-button
                  type="button"
                  (click)="$event.stopPropagation(); desfazerRemocao()"
                  [disabled]="disabled"
                >
                  <mat-icon matButtonIcon>undo</mat-icon>
                  <span>Desfazer remoção</span>
                </button>
              }
            </div>
          </div>
        }
      </div>

      @if (errorMessage) {
        <div class="upload-error" role="alert">
          <mat-icon>error_outline</mat-icon>
          <span>{{ errorMessage }}</span>
        </div>
      }
    </div>
  `,
  styles: [`
    .upload-section {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .upload-header {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      flex-wrap: wrap;
      gap: 8px;
    }

    .upload-label {
      font-size: 0.9rem;
      font-weight: 600;
      color: #1a202c;
    }

    .upload-hint {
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
      padding: 20px;
      transition: border-color 0.2s ease, background-color 0.2s ease;
    }

    .dropzone.drag-over {
      border-color: #1976d2;
      background-color: #eff6ff;
    }

    .dropzone.has-preview {
      border-style: solid;
      border-color: #e2e8f0;
      background-color: #ffffff;
    }

    .dropzone.has-error {
      border-color: #dc2626;
      background-color: #fef2f2;
    }

    .empty-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      gap: 8px;
      cursor: pointer;
      padding: 8px 0;
    }

    .empty-icon {
      font-size: 40px;
      width: 40px;
      height: 40px;
      color: #64748b;
    }

    .empty-title {
      margin: 0;
      font-size: 0.92rem;
      color: #475569;
    }

    .empty-actions {
      display: flex;
      gap: 8px;
      margin-top: 4px;
      flex-wrap: wrap;
      justify-content: center;
    }

    .preview-wrapper {
      display: flex;
      align-items: center;
      gap: 20px;
      flex-wrap: wrap;
    }

    .preview-image {
      width: 120px;
      height: 120px;
      border-radius: 10px;
      object-fit: cover;
      border: 1px solid #e2e8f0;
      background-color: #f1f5f9;
      flex-shrink: 0;
    }

    .preview-details {
      display: flex;
      flex-direction: column;
      gap: 6px;
      flex: 1 1 160px;
      min-width: 0;
    }

    .file-name {
      font-weight: 600;
      color: #1e293b;
      word-break: break-word;
    }

    .file-meta {
      font-size: 0.82rem;
      color: #64748b;
    }

    .preview-actions {
      display: flex;
      gap: 10px;
      margin-top: 8px;
      flex-wrap: wrap;
    }

    .upload-error {
      display: flex;
      align-items: center;
      gap: 6px;
      color: #dc2626;
      font-size: 0.82rem;
    }

    .upload-error mat-icon {
      font-size: 18px;
      width: 18px;
      height: 18px;
    }

    @media (max-width: 480px) {
      .dropzone {
        padding: 12px;
      }

      .preview-wrapper {
        gap: 12px;
      }

      .preview-image {
        width: 96px;
        height: 96px;
      }
    }
  `]
})
export class ImageUploadComponent implements OnChanges, OnDestroy {
  @Input() label = 'Imagem do Produto';
  @Input() existingImageUrl?: string | null = null;
  @Input() disabled = false;

  @Output() fileSelected = new EventEmitter<File | null>();
  @Output() removeChanged = new EventEmitter<boolean>();

  readonly accept = ALLOWED_IMAGE_ACCEPT;

  selectedFile: File | null = null;
  markedForRemoval = false;
  errorMessage: string | null = null;
  isDragOver = false;

  private objectUrl: string | null = null;
  private resolvedExistingUrl: string | null = null;
  private imageFailedToLoad = false;

  get displayUrl(): string | null {
    if (this.objectUrl) {
      return this.objectUrl;
    }
    if (!this.markedForRemoval && !this.imageFailedToLoad) {
      return this.resolvedExistingUrl;
    }
    return null;
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['existingImageUrl']) {
      this.imageFailedToLoad = false;
      this.resolvedExistingUrl = resolveImageUrl(this.existingImageUrl, Date.now());
    }
  }

  ngOnDestroy(): void {
    this.revokeObjectUrl();
  }

  onFileInputChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    if (file) {
      this.processFile(file);
    }
    input.value = '';
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    if (!this.disabled) {
      this.isDragOver = true;
    }
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    this.isDragOver = false;
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.isDragOver = false;
    if (this.disabled) {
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
      this.errorMessage = validationError;
      return;
    }

    this.errorMessage = null;
    this.revokeObjectUrl();
    this.selectedFile = file;
    this.markedForRemoval = false;
    this.imageFailedToLoad = false;
    this.objectUrl = URL.createObjectURL(file);

    this.fileSelected.emit(file);
    this.removeChanged.emit(false);
  }

  removerImagem(fileInput?: HTMLInputElement): void {
    if (fileInput) {
      fileInput.value = '';
    }
    this.errorMessage = null;
    this.revokeObjectUrl();
    const hadSelectedOnly = !!this.selectedFile && !this.existingImageUrl;
    this.selectedFile = null;
    this.markedForRemoval = !!this.existingImageUrl && !hadSelectedOnly;

    this.fileSelected.emit(null);
    this.removeChanged.emit(this.markedForRemoval);
  }

  desfazerRemocao(): void {
    this.markedForRemoval = false;
    this.imageFailedToLoad = false;
    this.removeChanged.emit(false);
  }

  onImageLoadError(): void {
    if (!this.objectUrl) {
      this.imageFailedToLoad = true;
    }
  }

  formatSize(bytes: number): string {
    return formatFileSize(bytes);
  }

  private revokeObjectUrl(): void {
    if (this.objectUrl) {
      URL.revokeObjectURL(this.objectUrl);
      this.objectUrl = null;
    }
  }
}
