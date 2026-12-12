import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { resolveImageUrl } from '../../utils/image-url.utils';

@Component({
  selector: 'app-image-thumbnail',
  standalone: true,
  imports: [CommonModule, MatIconModule, MatTooltipModule],
  template: `
    @if (resolvedUrl && !hasError) {
      <button
        type="button"
        class="thumb-button"
        (click)="onClick($event)"
        [matTooltip]="tooltip"
        [attr.aria-label]="tooltip"
      >
        <img
          [src]="resolvedUrl"
          [alt]="alt"
          class="thumb-img"
          [class.is-loaded]="isLoaded"
          loading="lazy"
          decoding="async"
          (load)="isLoaded = true"
          (error)="hasError = true"
        />
      </button>
    } @else {
      <div
        class="thumb-placeholder"
        [matTooltip]="emptyTooltip"
        aria-label="Sem imagem cadastrada"
      >
        <mat-icon>image_not_supported</mat-icon>
      </div>
    }
  `,
  styles: [`
    .thumb-button {
      width: 48px;
      height: 48px;
      padding: 0;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      overflow: hidden;
      background-color: #f8fafc;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      transition: transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease;
    }

    .thumb-button:hover {
      transform: scale(1.06);
      border-color: #1976d2;
      box-shadow: 0 3px 10px rgba(25, 118, 210, 0.22);
    }

    .thumb-img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
      opacity: 0;
      transition: opacity 160ms ease-out;
    }

    .thumb-img.is-loaded {
      opacity: 1;
    }

    @media (prefers-reduced-motion: reduce) {
      .thumb-img {
        transition: none;
      }
    }

    .thumb-placeholder {
      width: 48px;
      height: 48px;
      border-radius: 8px;
      border: 1px dashed #cbd5e1;
      background-color: #f8fafc;
      color: #94a3b8;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }

    .thumb-placeholder mat-icon {
      font-size: 20px;
      width: 20px;
      height: 20px;
    }
  `]
})
export class ImageThumbnailComponent implements OnChanges {
  @Input() imagemUrl?: string | null = null;
  @Input() alt = 'Imagem do produto';
  @Input() tooltip = 'Clique para ampliar imagem';
  @Input() emptyTooltip = 'Sem imagem cadastrada';
  @Input() cacheBuster?: number;

  @Output() previewClick = new EventEmitter<Event>();

  resolvedUrl: string | null = null;
  hasError = false;
  isLoaded = false;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['imagemUrl'] || changes['cacheBuster']) {
      this.hasError = false;
      this.isLoaded = false;
      this.resolvedUrl = resolveImageUrl(this.imagemUrl, this.cacheBuster);
    }
  }

  onClick(event: Event): void {
    event.stopPropagation();
    this.previewClick.emit(event);
  }
}
