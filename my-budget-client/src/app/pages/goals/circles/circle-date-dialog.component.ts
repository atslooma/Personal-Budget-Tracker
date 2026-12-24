import { Component, ElementRef, effect, input, output, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { todayYmd } from '../../../shared/format';
import { IconComponent } from '../../../shared/icon.component';
import { TPipe } from '../../../shared/t.pipe';

// نافذة صغيرة لتأكيد تسجيل دفعة أو استلام مع اختيار التاريخ
@Component({
  selector: 'app-circle-date-dialog',
  imports: [FormsModule, IconComponent, TPipe],
  template: `
    <div class="overlay" (click)="cancel()">
      <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="cdTitle" (click)="$event.stopPropagation()">
        <div class="sheet-head">
          <h2 id="cdTitle">{{ title() }}</h2>
          <button type="button" class="icon-btn" (click)="cancel()" [attr.aria-label]="'close' | t"><app-icon name="x" /></button>
        </div>
        <p class="lead">{{ body() }}</p>
        @if (warning()) {
          <div class="alert warn" role="note"><app-icon name="alert" [size]="18" /> {{ warning() }}</div>
        }
        @if (error()) {
          <div class="alert error" role="alert"><app-icon name="alert" [size]="18" /> {{ error() }}</div>
        }
        <form (ngSubmit)="submit()" novalidate>
          <div class="field">
            <label for="cdDate">{{ dateLabel() | t }}</label>
            <input #dateInput id="cdDate" type="date" name="date" [(ngModel)]="date" [max]="today"
                   [attr.aria-invalid]="!!dateError()" [attr.aria-describedby]="dateError() ? 'cdDateErr' : null">
            @if (dateError(); as e) { <p class="err" id="cdDateErr">{{ e | t }}</p> }
          </div>
          <div class="actions">
            <button type="button" class="btn btn-ghost" (click)="cancel()" [disabled]="busy()">{{ 'cancel' | t }}</button>
            <button type="submit" class="btn btn-primary" [disabled]="busy()">
              @if (busy()) { <span class="spinner" aria-hidden="true"></span> }
              {{ 'confirm' | t }}
            </button>
          </div>
        </form>
      </div>
    </div>
  `,
  host: { '(document:keydown.escape)': 'cancel()' }
})
export class CircleDateDialogComponent {
  private readonly dateInput = viewChild<ElementRef<HTMLInputElement>>('dateInput');

  readonly title = input.required<string>();
  readonly body = input<string>('');
  readonly warning = input<string | null>(null);
  readonly dateLabel = input<string>('paid_date');
  readonly busy = input(false);
  readonly error = input<string | null>(null);
  readonly confirmed = output<string>();
  readonly closed = output<void>();

  protected readonly today = todayYmd();
  protected date = this.today;
  private readonly submitted = signal(false);

  constructor() {
    effect(() => {
      this.title();
      setTimeout(() => this.dateInput()?.nativeElement.focus());
    });
  }

  protected dateError(): string | null {
    if (!this.submitted()) return null;
    if (!this.date) return 'err_date';
    return this.date > this.today ? 'err_date_future' : null;
  }

  protected submit(): void {
    this.submitted.set(true);
    if (this.dateError()) return;
    this.confirmed.emit(this.date);
  }

  protected cancel(): void {
    if (!this.busy()) this.closed.emit();
  }
}
