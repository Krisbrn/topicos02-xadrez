import { Component, Input, forwardRef, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';

const RATING_LABELS: Record<number, string> = {
  1: 'Muito ruim',
  2: 'Ruim',
  3: 'Regular',
  4: 'Bom',
  5: 'Excelente'
};

@Component({
  selector: 'app-star-rating',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => StarRatingComponent),
      multi: true
    }
  ],
  template: `
    <div
      class="star-rating"
      [class.readonly]="readonly"
      [class.disabled]="isDisabled()"
      [class.size-sm]="size === 'sm'"
      [class.size-md]="size === 'md'"
      [class.size-lg]="size === 'lg'"
      [attr.role]="readonly ? 'img' : 'radiogroup'"
      [attr.aria-label]="ariaLabelText"
      (mouseleave)="onMouseLeave()"
    >
      <div class="stars-row">
        @for (star of stars; track star) {
          @if (readonly) {
            <mat-icon
              class="star-icon"
              [class.filled]="starIcon(star) !== 'star_border'"
              aria-hidden="true"
            >
              {{ starIcon(star) }}
            </mat-icon>
          } @else {
            <button
              type="button"
              class="star-btn"
              role="radio"
              [attr.aria-checked]="currentValue() === star"
              [attr.aria-label]="star + ' de 5 estrelas — ' + labelFor(star)"
              [disabled]="isDisabled()"
              (mouseenter)="onHover(star)"
              (focus)="onHover(star)"
              (blur)="onBlur()"
              (click)="selectStar(star)"
              (keydown)="onKeyDown($event, star)"
            >
              <mat-icon
                class="star-icon"
                [class.filled]="activeDisplayValue >= star"
                aria-hidden="true"
              >
                {{ activeDisplayValue >= star ? 'star' : 'star_border' }}
              </mat-icon>
            </button>
          }
        }
      </div>

      @if (isEmptyState) {
        <span class="rating-empty">{{ emptyText }}</span>
      } @else {
        @if (readonly && showValue) {
          <span class="rating-number">{{ currentValue() | number: '1.1-1' }}</span>
        }

        @if (readonly && count !== null && count !== undefined) {
          <span class="rating-count">({{ count }})</span>
        }
      }

      @if (!readonly && showDescriptiveLabel) {
        <span class="rating-label" [class.placeholder]="activeDisplayValue === 0">
          {{ activeDisplayValue > 0 ? labelFor(activeDisplayValue) : 'Selecione uma nota' }}
        </span>
      }
    </div>
  `,
  styles: [`
    .star-rating {
      display: inline-flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 6px;
      max-width: 100%;
      user-select: none;
    }

    .stars-row {
      display: inline-flex;
      align-items: center;
      gap: 2px;
    }

    .star-btn {
      background: transparent;
      border: none;
      padding: 2px;
      margin: 0;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      border-radius: 6px;
      transition: transform 0.12s ease, background-color 0.12s ease;
    }

    .star-btn:hover:not(:disabled) {
      transform: scale(1.12);
      background-color: rgba(245, 158, 11, 0.12);
    }

    .star-btn:focus-visible {
      outline: 2px solid #0284c7;
      outline-offset: 2px;
    }

    .star-btn:disabled {
      cursor: not-allowed;
      opacity: 0.55;
    }

    .star-icon {
      color: #cbd5e1;
      transition: color 0.12s ease;
    }

    .star-icon.filled {
      color: #f59e0b;
    }

    .size-sm .star-icon {
      font-size: 16px;
      width: 16px;
      height: 16px;
    }

    .size-md .star-icon {
      font-size: 22px;
      width: 22px;
      height: 22px;
    }

    .size-lg .star-btn {
      min-width: 44px;
      min-height: 44px;
      padding: 6px;
    }

    .size-lg .star-icon {
      font-size: 30px;
      width: 30px;
      height: 30px;
    }

    .rating-number {
      font-weight: 700;
      color: #1e293b;
      font-size: 0.9rem;
      font-variant-numeric: tabular-nums;
    }

    .size-sm .rating-number {
      font-size: 0.8rem;
    }

    .rating-count {
      color: var(--star-rating-meta-color, #64748b);
      text-decoration: var(--star-rating-meta-decoration, none);
      font-size: 0.82rem;
      font-variant-numeric: tabular-nums;
    }

    .size-sm .rating-count {
      font-size: 0.76rem;
    }

    .rating-empty {
      color: var(--star-rating-meta-color, #64748b);
      text-decoration: var(--star-rating-meta-decoration, none);
      font-size: 0.78rem;
      font-weight: 500;
    }

    .size-sm .rating-empty {
      font-size: 0.76rem;
    }

    .rating-label {
      font-size: 0.88rem;
      font-weight: 600;
      color: #b45309;
      margin-left: 4px;
    }

    .rating-label.placeholder {
      font-weight: 400;
      color: #64748b;
    }

    @media (prefers-reduced-motion: reduce) {
      .star-btn,
      .star-icon {
        transition: none;
      }
    }
  `]
})
export class StarRatingComponent implements ControlValueAccessor {
  readonly stars = [1, 2, 3, 4, 5] as const;

  @Input() readonly = false;
  @Input() size: 'sm' | 'md' | 'lg' = 'md';
  @Input() showValue = false;
  @Input() showDescriptiveLabel = true;
  @Input() count: number | null = null;
  @Input() emptyText: string | null = null;

  @Input()
  set value(val: number | null | undefined) {
    this.currentValue.set(typeof val === 'number' && !Number.isNaN(val) ? val : 0);
  }

  readonly currentValue = signal<number>(0);
  readonly hoveredValue = signal<number>(0);
  readonly isDisabled = signal<boolean>(false);

  private onChange: (value: number) => void = () => {};
  private onTouched: () => void = () => {};

  get activeDisplayValue(): number {
    return this.hoveredValue() > 0 ? this.hoveredValue() : this.currentValue();
  }

  get isEmptyState(): boolean {
    return (
      this.readonly &&
      Boolean(this.emptyText) &&
      (this.count ?? 0) === 0 &&
      this.currentValue() === 0
    );
  }

  get ariaLabelText(): string {
    if (this.isEmptyState) {
      return this.emptyText!;
    }
    if (this.readonly) {
      const nota = this.currentValue().toFixed(1);
      if (this.count !== null && this.count !== undefined) {
        const sufixo = this.count === 1 ? 'avaliação' : 'avaliações';
        return `Nota ${nota} de 5 baseada em ${this.count} ${sufixo}`;
      }
      return `Nota ${nota} de 5 estrelas`;
    }
    return 'Selecione uma avaliação de 1 a 5 estrelas';
  }

  starIcon(star: number): 'star' | 'star_half' | 'star_border' {
    const val = this.currentValue();
    if (val >= star - 0.25) {
      return 'star';
    }
    if (val >= star - 0.75) {
      return 'star_half';
    }
    return 'star_border';
  }

  labelFor(star: number): string {
    return RATING_LABELS[Math.round(star)] ?? '';
  }

  onHover(star: number): void {
    if (!this.readonly && !this.isDisabled()) {
      this.hoveredValue.set(star);
    }
  }

  onMouseLeave(): void {
    this.hoveredValue.set(0);
  }

  onBlur(): void {
    this.hoveredValue.set(0);
    this.onTouched();
  }

  selectStar(star: number): void {
    if (this.readonly || this.isDisabled()) {
      return;
    }
    this.currentValue.set(star);
    this.onChange(star);
    this.onTouched();
  }

  onKeyDown(event: KeyboardEvent, currentStar: number): void {
    if (this.readonly || this.isDisabled()) {
      return;
    }
    if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
      event.preventDefault();
      this.selectStar(Math.min(5, (this.currentValue() || currentStar) + 1));
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
      event.preventDefault();
      this.selectStar(Math.max(1, (this.currentValue() || currentStar) - 1));
    } else if (/^[1-5]$/.test(event.key)) {
      event.preventDefault();
      this.selectStar(Number(event.key));
    }
  }

  writeValue(value: number | null): void {
    this.currentValue.set(typeof value === 'number' && !Number.isNaN(value) ? value : 0);
  }

  registerOnChange(fn: (value: number) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.isDisabled.set(isDisabled);
  }
}
