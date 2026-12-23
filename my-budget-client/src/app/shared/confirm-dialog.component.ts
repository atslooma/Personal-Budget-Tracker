import { Component, ElementRef, effect, inject, viewChild } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { ConfirmService } from './confirm.service';
import { TPipe } from './t.pipe';

@Component({
  selector: 'app-confirm-dialog',
  imports: [TPipe],
  host: { '(document:keydown.escape)': 'onEscape()' },
  template: `
    @if (confirm.state(); as s) {
      <div class="overlay" (click)="confirm.close(false)">
        <div class="sheet" role="alertdialog" aria-modal="true" aria-labelledby="confirmTitle" aria-describedby="confirmBody"
             (click)="$event.stopPropagation()">
          <h2 id="confirmTitle">{{ s.title }}</h2>
          @if (s.body) { <p class="lead" id="confirmBody">{{ s.body }}</p> }
          <div class="actions">
            <button #cancelBtn type="button" class="btn btn-ghost" (click)="confirm.close(false)">{{ 'cancel' | t }}</button>
            <button type="button" class="btn" [class.btn-danger]="s.danger !== false" [class.btn-primary]="s.danger === false"
                    (click)="confirm.close(true)">{{ s.confirmText }}</button>
          </div>
        </div>
      </div>
    }
  `
})
export class ConfirmDialogComponent {
  protected readonly confirm = inject(ConfirmService);
  private readonly document = inject(DOCUMENT);
  private readonly cancelBtn = viewChild<ElementRef<HTMLButtonElement>>('cancelBtn');
  private lastFocus: HTMLElement | null = null;

  constructor() {
    // عند الفتح: التركيز على "إلغاء" (الخيار الآمن)، وعند الإغلاق: إرجاع التركيز لمكانه
    effect(() => {
      const open = this.confirm.state() !== null;
      this.document.body.classList.toggle('lock', open);
      if (open) {
        this.lastFocus = this.document.activeElement as HTMLElement | null;
        setTimeout(() => this.cancelBtn()?.nativeElement.focus());
      } else if (this.lastFocus) {
        this.lastFocus.focus?.();
        this.lastFocus = null;
      }
    });
  }

  protected onEscape(): void {
    if (this.confirm.state()) this.confirm.close(false);
  }
}
