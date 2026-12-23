import { Injectable, signal } from '@angular/core';

export interface ConfirmOptions {
  title: string;
  body?: string;
  confirmText: string;
  danger?: boolean;
}

interface ConfirmState extends ConfirmOptions {
  resolve: (ok: boolean) => void;
}

// نافذة تأكيد قبل الحذف أو الخروج: const ok = await confirm.ask({...})
@Injectable({ providedIn: 'root' })
export class ConfirmService {
  readonly state = signal<ConfirmState | null>(null);

  ask(options: ConfirmOptions): Promise<boolean> {
    this.state()?.resolve(false);
    return new Promise((resolve) => this.state.set({ ...options, resolve }));
  }

  close(ok: boolean): void {
    const current = this.state();
    this.state.set(null);
    current?.resolve(ok);
  }
}
