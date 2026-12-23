import { Injectable, signal } from '@angular/core';
import { Transaction, TransactionType } from '../core/models';

export interface TransactionDialogOptions {
  type: TransactionType;
  transaction?: Transaction; // للتعديل
}

// يفتح نافذة إضافة/تعديل معاملة من أي صفحة
@Injectable({ providedIn: 'root' })
export class TransactionDialogService {
  readonly state = signal<TransactionDialogOptions | null>(null);

  open(options: TransactionDialogOptions): void {
    this.state.set(options);
  }

  close(): void {
    this.state.set(null);
  }
}
