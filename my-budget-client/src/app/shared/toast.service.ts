import { Injectable, signal } from '@angular/core';

export interface Toast {
  id: number;
  type: 'ok' | 'err' | 'warn';
  message: string;
}

// رسائل النجاح والفشل المؤقتة
@Injectable({ providedIn: 'root' })
export class ToastService {
  readonly toasts = signal<Toast[]>([]);
  private nextId = 1;

  success(message: string): void {
    this.show('ok', message);
  }

  error(message: string): void {
    this.show('err', message);
  }

  warning(message: string): void {
    this.show('warn', message);
  }

  dismiss(id: number): void {
    this.toasts.update((list) => list.filter((t) => t.id !== id));
  }

  private show(type: Toast['type'], message: string): void {
    const id = this.nextId++;
    this.toasts.update((list) => [...list.slice(-2), { id, type, message }]);
    setTimeout(() => this.dismiss(id), type === 'ok' ? 3500 : 6000);
  }
}
