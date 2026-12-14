import { Injectable } from '@angular/core';

export type PendingAuthAction =
  | {
      type: 'ADD_TO_CART';
      jogoId: number;
      quantidade: number;
    }
  | {
      type: 'BUY_NOW';
      jogoId: number;
      quantidade: number;
    }
  | {
      type: 'ADD_TO_WISHLIST';
      jogoId: number;
    };

type StoredPendingAuthAction = PendingAuthAction & {
  expiresAt: number;
};

const STORAGE_KEY = 'gambito:pending-auth-action';
const DEFAULT_TTL_MS = 15 * 60 * 1000;

@Injectable({
  providedIn: 'root'
})
export class PendingActionService {
  save(action: PendingAuthAction, ttlMs = DEFAULT_TTL_MS): void {
    const storage = this.getStorage();
    if (!storage) {
      return;
    }

    const payload: StoredPendingAuthAction = {
      ...action,
      expiresAt: Date.now() + ttlMs
    };

    try {
      storage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignora ambientes com sessionStorage indisponível ou restrito.
    }
  }

  consume(): PendingAuthAction | null {
    const storage = this.getStorage();
    if (!storage) {
      return null;
    }

    let raw: string | null = null;
    try {
      raw = storage.getItem(STORAGE_KEY);
      storage.removeItem(STORAGE_KEY);
    } catch {
      return null;
    }

    if (!raw) {
      return null;
    }

    try {
      const parsed = JSON.parse(raw) as Partial<StoredPendingAuthAction> | null;
      if (!parsed || typeof parsed.expiresAt !== 'number' || parsed.expiresAt <= Date.now()) {
        return null;
      }

      if (typeof parsed.jogoId !== 'number' || !Number.isInteger(parsed.jogoId) || parsed.jogoId <= 0) {
        return null;
      }

      if (parsed.type === 'ADD_TO_CART' || parsed.type === 'BUY_NOW') {
        const quantidade =
          typeof parsed.quantidade === 'number' &&
          Number.isInteger(parsed.quantidade) &&
          parsed.quantidade > 0
            ? parsed.quantidade
            : 1;
        return {
          type: parsed.type,
          jogoId: parsed.jogoId,
          quantidade
        };
      }

      if (parsed.type === 'ADD_TO_WISHLIST') {
        return {
          type: 'ADD_TO_WISHLIST',
          jogoId: parsed.jogoId
        };
      }

      return null;
    } catch {
      return null;
    }
  }

  clear(): void {
    const storage = this.getStorage();
    if (!storage) {
      return;
    }

    try {
      storage.removeItem(STORAGE_KEY);
    } catch {
      // Ignora ambientes com sessionStorage indisponível.
    }
  }

  private getStorage(): Storage | null {
    if (typeof window === 'undefined') {
      return null;
    }

    try {
      return window.sessionStorage;
    } catch {
      return null;
    }
  }
}
