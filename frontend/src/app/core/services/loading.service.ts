import { Injectable, signal } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class LoadingService {
  private readonly activeRequests = signal<number>(0);
  readonly isLoading = signal<boolean>(false);

  show(): void {
    this.activeRequests.update((count) => {
      const next = count + 1;
      this.isLoading.set(true);
      return next;
    });
  }

  hide(): void {
    this.activeRequests.update((count) => {
      const next = Math.max(0, count - 1);
      this.isLoading.set(next > 0);
      return next;
    });
  }
}

