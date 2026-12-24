import { Component, inject } from '@angular/core';
import { IconComponent } from './icon.component';
import { TPipe } from './t.pipe';
import { ToastService } from './toast.service';

@Component({
  selector: 'app-toasts',
  imports: [IconComponent, TPipe],
  template: `
    <div class="toasts" role="status" aria-live="polite">
      @for (toast of toasts.toasts(); track toast.id) {
        <div class="toast" [class.ok]="toast.type === 'ok'" [class.err]="toast.type === 'err'" [class.warn]="toast.type === 'warn'">
          <app-icon [name]="toast.type === 'ok' ? 'check' : 'alert'" [size]="18" />
          <span>{{ toast.message }}</span>
          <button type="button" class="icon-btn" (click)="toasts.dismiss(toast.id)" [attr.aria-label]="'dismiss' | t">
            <app-icon name="x" [size]="16" />
          </button>
        </div>
      }
    </div>
  `
})
export class ToastsComponent {
  protected readonly toasts = inject(ToastService);
}
