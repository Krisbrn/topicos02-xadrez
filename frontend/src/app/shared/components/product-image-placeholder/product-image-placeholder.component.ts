import { Component, computed, effect, input, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { resolveImageUrl } from '../../utils/image-url.utils';

@Component({
  selector: 'app-product-image-placeholder',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  host: {
    '[class.host-mini]': "variant() === 'mini'"
  },
  template: `
    <div
      class="media-frame"
      [class.variant-card]="variant() === 'card'"
      [class.variant-detail]="variant() === 'detail'"
      [class.variant-mini]="variant() === 'mini'"
    >
      @if (resolvedUrl() && !hasError()) {
        @if (!isLoaded()) {
          <div class="media-skeleton" aria-hidden="true"></div>
        }
        <img
          [src]="resolvedUrl()!"
          [alt]="alt()"
          class="media-image"
          [class.is-loaded]="isLoaded()"
          [attr.loading]="variant() === 'detail' ? 'eager' : 'lazy'"
          [attr.fetchpriority]="variant() === 'detail' ? 'high' : 'auto'"
          decoding="async"
          (load)="onImageLoad()"
          (error)="onImageError()"
        />
      } @else {
        <div class="placeholder-surface" role="img" [attr.aria-label]="placeholderAriaLabel()">
          <mat-icon class="placeholder-icon" aria-hidden="true">{{ placeholderIcon() }}</mat-icon>
          @if (variant() !== 'mini') {
            <span class="placeholder-label">{{ placeholderLabel() }}</span>
          }
        </div>
      }
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
      }

      :host(.host-mini) {
        width: auto;
        flex-shrink: 0;
      }

      .media-frame {
        position: relative;
        width: 100%;
        overflow: hidden;
        background-color: #f1f5f9;
        border-bottom: 1px solid #e2e8f0;
      }

      .media-frame.variant-card {
        aspect-ratio: 16 / 10;
        border-top-left-radius: var(--media-card-top-radius, 0);
        border-top-right-radius: var(--media-card-top-radius, 0);
      }

      .media-frame.variant-detail {
        aspect-ratio: 16 / 10;
        border-radius: 12px;
        border: 1px solid #e2e8f0;
      }

      .media-frame.variant-mini {
        width: 56px;
        height: 56px;
        border-radius: 8px;
        border: 1px solid #e2e8f0;
      }

      .media-skeleton {
        position: absolute;
        inset: 0;
        background: linear-gradient(90deg, #f1f5f9 25%, #e2e8f0 50%, #f1f5f9 75%);
        background-size: 200% 100%;
        animation: media-shimmer 1.3s ease-in-out infinite;
      }

      @keyframes media-shimmer {
        0% {
          background-position: 200% 0;
        }
        100% {
          background-position: -200% 0;
        }
      }

      .media-image {
        position: relative;
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
        opacity: 0;
        transform: scale(var(--media-image-scale, 1));
        transition: opacity 180ms ease-out, transform 220ms ease;
      }

      .media-image.is-loaded {
        opacity: 1;
      }

      @media (prefers-reduced-motion: reduce) {
        .media-skeleton {
          animation: none;
          background: #f1f5f9;
        }

        .media-image {
          transition: none;
          transform: none;
        }

        .placeholder-icon {
          transition: none;
          transform: none;
        }
      }

      .placeholder-surface {
        width: 100%;
        height: 100%;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 6px;
        background-color: #f1f5f9;
        color: #94a3b8;
        user-select: none;
      }

      .placeholder-icon {
        font-size: 36px;
        width: 36px;
        height: 36px;
        color: var(--media-placeholder-icon-color, inherit);
        transform: scale(var(--media-placeholder-scale, 1));
        transition: color 180ms ease, transform 220ms ease;
      }

      .variant-detail .placeholder-icon {
        font-size: 48px;
        width: 48px;
        height: 48px;
      }

      .variant-mini .placeholder-icon {
        font-size: 22px;
        width: 22px;
        height: 22px;
      }

      .placeholder-label {
        font-size: 0.8rem;
        font-weight: 500;
        letter-spacing: 0.02em;
        color: #64748b;
      }
    `
  ]
})
export class ProductImagePlaceholderComponent {
  readonly imagemUrl = input<string | null | undefined>(null);
  readonly alt = input<string>('Imagem do produto');
  readonly variant = input<'card' | 'detail' | 'mini'>('card');
  readonly placeholderLabel = input<string>('Sem imagem');
  readonly placeholderIcon = input<string>('image_not_supported');

  readonly hasError = signal(false);
  readonly isLoaded = signal(false);

  readonly resolvedUrl = computed(() => resolveImageUrl(this.imagemUrl()));

  readonly placeholderAriaLabel = computed(
    () => `${this.alt()} (${this.placeholderLabel()})`
  );

  constructor() {
    effect(() => {
      this.resolvedUrl();
      this.hasError.set(false);
      this.isLoaded.set(false);
    });
  }

  onImageLoad(): void {
    this.isLoaded.set(true);
  }

  onImageError(): void {
    this.isLoaded.set(false);
    this.hasError.set(true);
  }
}
