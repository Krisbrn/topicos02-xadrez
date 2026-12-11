import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { resolveImageUrl } from '../../utils/image-url.utils';

export interface ImageGalleryItem {
  label: string;
  sublabel?: string;
  imagemUrl: string;
}

export interface ImagePreviewDialogData {
  titulo: string;
  subtitulo?: string;
  descricao?: string;
  badges?: string[];
  imagemUrl?: string | null;
  galeria?: ImageGalleryItem[];
}

@Component({
  selector: 'app-image-preview-dialog',
  standalone: true,
  imports: [CommonModule, MatDialogModule, MatButtonModule, MatIconModule],
  template: `
    <div class="dialog-header">
      <div class="dialog-titles">
        <h2 mat-dialog-title>{{ data.titulo }}</h2>
        @if (data.subtitulo) {
          <p class="dialog-subtitle">{{ data.subtitulo }}</p>
        }
      </div>
      <button mat-icon-button mat-dialog-close type="button" aria-label="Fechar visualização">
        <mat-icon>close</mat-icon>
      </button>
    </div>

    <mat-dialog-content class="dialog-body">
      <div class="main-image-container">
        @if (activeImageUrl && !activeImageError) {
          <img
            [src]="activeImageUrl"
            [alt]="activeLabel"
            class="main-image"
            (error)="activeImageError = true"
          />
        } @else {
          <div class="no-image-box">
            <mat-icon>image_not_supported</mat-icon>
            <span>Sem imagem disponível</span>
          </div>
        }
      </div>

      @if (activeLabel && galleryItems.length > 1) {
        <div class="active-caption">{{ activeLabel }}</div>
      }

      @if (data.badges && data.badges.length > 0) {
        <div class="badges-row">
          @for (badge of data.badges; track badge) {
            <span class="info-badge">{{ badge }}</span>
          }
        </div>
      }

      @if (data.descricao) {
        <p class="dialog-description">{{ data.descricao }}</p>
      }

      @if (galleryItems.length > 1) {
        <div class="gallery-section">
          <span class="gallery-title">Imagens relacionadas</span>
          <div class="gallery-strip">
            @for (item of galleryItems; track item.url + item.label) {
              <button
                type="button"
                class="gallery-thumb"
                [class.active]="activeImageUrl === item.url"
                (click)="selectGalleryItem(item)"
              >
                <img [src]="item.url" [alt]="item.label" />
                <span class="gallery-thumb-label">{{ item.label }}</span>
              </button>
            }
          </div>
        </div>
      }
    </mat-dialog-content>

    <mat-dialog-actions align="end" class="dialog-actions">
      <button mat-flat-button color="primary" mat-dialog-close type="button">Fechar</button>
    </mat-dialog-actions>
  `,
  styles: [`
    .dialog-header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 12px;
      padding: 16px 20px 8px 24px;
      border-bottom: 1px solid #e2e8f0;
    }

    .dialog-titles {
      min-width: 0;
      flex: 1;
    }

    .dialog-titles h2 {
      margin: 0;
      padding: 0;
      font-size: 1.2rem;
      font-weight: 600;
      color: #1e293b;
      line-height: 1.3;
      overflow-wrap: anywhere;
    }

    .dialog-titles h2::before {
      display: none;
    }

    .dialog-subtitle {
      margin: 4px 0 0 0;
      font-size: 0.85rem;
      color: #64748b;
    }

    .dialog-body {
      padding: 20px 24px !important;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    .main-image-container {
      display: flex;
      align-items: center;
      justify-content: center;
      background-color: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      min-height: 240px;
      max-height: 60vh;
      overflow: hidden;
    }

    .main-image {
      max-width: 100%;
      max-height: 60vh;
      object-fit: contain;
      display: block;
    }

    .no-image-box {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
      color: #94a3b8;
      padding: 40px 16px;
    }

    .no-image-box mat-icon {
      font-size: 48px;
      width: 48px;
      height: 48px;
      line-height: 1;
    }

    .active-caption {
      text-align: center;
      font-size: 0.82rem;
      font-weight: 500;
      color: #475569;
    }

    .badges-row {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }

    .info-badge {
      background-color: #eff6ff;
      color: #1d4ed8;
      border-radius: 999px;
      padding: 4px 12px;
      font-size: 0.8rem;
      font-weight: 600;
    }

    .dialog-description {
      margin: 0;
      font-size: 0.9rem;
      color: #475569;
      line-height: 1.5;
    }

    .gallery-section {
      display: flex;
      flex-direction: column;
      gap: 8px;
      padding-top: 8px;
      border-top: 1px solid #e2e8f0;
    }

    .gallery-title {
      font-size: 0.8rem;
      font-weight: 600;
      color: #64748b;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }

    .gallery-strip {
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
    }

    .gallery-thumb {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;
      padding: 6px;
      border-radius: 10px;
      border: 2px solid #e2e8f0;
      background-color: #ffffff;
      cursor: pointer;
      width: 88px;
      transition: border-color 0.18s ease, transform 0.15s ease;
    }

    .gallery-thumb:hover {
      border-color: #93c5fd;
      transform: translateY(-1px);
    }

    .gallery-thumb.active {
      border-color: #1976d2;
      background-color: #eff6ff;
    }

    .gallery-thumb img {
      width: 68px;
      height: 52px;
      object-fit: cover;
      border-radius: 6px;
    }

    .gallery-thumb-label {
      font-size: 0.72rem;
      font-weight: 500;
      color: #334155;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      max-width: 74px;
    }

    .dialog-actions {
      padding: 16px 24px 20px;
      gap: 12px;
      border-top: 1px solid #e2e8f0;
    }

    @media (max-width: 600px) {
      .dialog-header {
        padding: 12px 12px 8px 16px;
      }

      .dialog-body {
        padding: 14px 16px !important;
      }

      .dialog-actions {
        padding: 12px 16px 16px;
      }
    }
  `]
})
export class ImagePreviewDialogComponent {
  readonly dialogRef = inject(MatDialogRef<ImagePreviewDialogComponent>);
  readonly data = inject<ImagePreviewDialogData>(MAT_DIALOG_DATA);

  readonly galleryItems: Array<{ label: string; url: string }> = [];
  activeImageUrl: string | null = null;
  activeLabel = '';
  activeImageError = false;

  constructor() {
    const cacheBuster = Date.now();
    const mainResolved = resolveImageUrl(this.data.imagemUrl, cacheBuster);

    if (mainResolved) {
      this.galleryItems.push({ label: 'Principal', url: mainResolved });
    }

    if (this.data.galeria) {
      for (const item of this.data.galeria) {
        const resolved = resolveImageUrl(item.imagemUrl, cacheBuster);
        if (resolved) {
          this.galleryItems.push({ label: item.label, url: resolved });
        }
      }
    }

    if (this.galleryItems.length > 0) {
      this.activeImageUrl = this.galleryItems[0].url;
      this.activeLabel = this.galleryItems[0].label;
    }
  }

  selectGalleryItem(item: { label: string; url: string }): void {
    this.activeImageUrl = item.url;
    this.activeLabel = item.label;
    this.activeImageError = false;
  }
}
