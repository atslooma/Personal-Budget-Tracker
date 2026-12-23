import { Injectable, effect, signal } from '@angular/core';

const PRIVACY_KEY = 'mybudget.privacy';

// وضع الخصوصية: إخفاء المبالغ (في الواجهة فقط)
@Injectable({ providedIn: 'root' })
export class PrivacyService {
  readonly hidden = signal<boolean>(this.read());

  constructor() {
    effect(() => {
      try {
        localStorage.setItem(PRIVACY_KEY, this.hidden() ? '1' : '0');
      } catch {}
    });
  }

  toggle(): void {
    this.hidden.update((v) => !v);
  }

  private read(): boolean {
    try {
      return localStorage.getItem(PRIVACY_KEY) === '1';
    } catch {
      return false;
    }
  }
}
