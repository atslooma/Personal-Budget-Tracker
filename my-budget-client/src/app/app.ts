import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ConfirmDialogComponent } from './shared/confirm-dialog.component';
import { I18nService } from './shared/i18n.service';
import { ToastsComponent } from './shared/toasts.component';
import { TransactionDialogComponent } from './shared/transaction-dialog.component';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, ToastsComponent, ConfirmDialogComponent, TransactionDialogComponent],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  // إنشاء خدمة اللغة مبكرًا حتى يُضبط الاتجاه (RTL/LTR) قبل عرض أي صفحة
  private readonly i18n = inject(I18nService);
}
