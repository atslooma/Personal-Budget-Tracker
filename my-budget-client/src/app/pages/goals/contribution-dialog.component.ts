import { Component, ElementRef, computed, effect, inject, input, output, signal, viewChild } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { SavingsGoalApi } from '../../core/api.services';
import { SavingsGoal } from '../../core/models';
import { MAX_AMOUNT, parseAmount } from '../../shared/amount';
import { apiErrorMessage } from '../../shared/api-error';
import { goalName, todayYmd } from '../../shared/format';
import { I18nService } from '../../shared/i18n.service';
import { IconComponent } from '../../shared/icon.component';
import { MoneyPipe } from '../../shared/money.pipe';
import { TPipe } from '../../shared/t.pipe';
import { ToastService } from '../../shared/toast.service';

// إيداع في هدف أو سحب منه
@Component({
  selector: 'app-contribution-dialog',
  imports: [ReactiveFormsModule, IconComponent, TPipe, MoneyPipe],
  providers: [MoneyPipe],
  templateUrl: './contribution-dialog.component.html',
  host: { '(document:keydown.escape)': 'cancel()' }
})
export class ContributionDialogComponent {
  private readonly api = inject(SavingsGoalApi);
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastService);
  private readonly money = inject(MoneyPipe);
  private readonly fb = inject(FormBuilder);
  private readonly amountInput = viewChild<ElementRef<HTMLInputElement>>('amountInput');

  readonly goal = input.required<SavingsGoal>();
  readonly mode = input<'Deposit' | 'Withdraw'>('Deposit');
  readonly closed = output<void>();

  protected readonly today = todayYmd();
  protected readonly submitting = signal(false);
  protected readonly submitted = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly form = this.fb.nonNullable.group({
    amount: [''],
    date: [''],
    note: ['', Validators.maxLength(250)]
  });

  protected readonly title = computed(() =>
    this.i18n.t(this.mode() === 'Deposit' ? 'deposit_title' : 'withdraw_title', {
      name: goalName(this.i18n, this.goal().name, this.goal().defaultKey)
    })
  );

  constructor() {
    effect(() => {
      this.goal();
      this.form.reset({ amount: '', date: this.today, note: '' });
      setTimeout(() => this.amountInput()?.nativeElement.focus());
    });
  }

  protected amountError(): string | null {
    const c = this.form.controls.amount;
    if (!(c.touched || this.submitted())) return null;
    if (!c.value.trim()) return 'err_required';
    const n = parseAmount(c.value);
    if (n === null || n <= 0) return 'err_amount';
    if (n > MAX_AMOUNT) return 'err_amount_big';
    if (this.mode() === 'Withdraw' && n > this.goal().savedAmount) return 'err_withdraw_too_much';
    return null;
  }

  protected dateError(): string | null {
    const d = this.form.controls.date.value;
    if (!(this.form.controls.date.touched || this.submitted())) return null;
    if (!d) return 'err_date';
    return d > this.today ? 'err_date_future' : null;
  }

  protected save(): void {
    this.submitted.set(true);
    this.error.set(null);
    if (this.amountError() || this.dateError() || this.form.invalid) return;

    const amount = parseAmount(this.form.controls.amount.value)!;
    const v = this.form.getRawValue();
    this.submitting.set(true);
    this.api
      .addContribution(this.goal().id, { type: this.mode(), amount, date: v.date, note: v.note.trim() || null })
      .subscribe({
        next: () => {
          this.submitting.set(false);
          this.toast.success(
            this.i18n.t(this.mode() === 'Deposit' ? 'toast_deposit' : 'toast_withdraw', { amount: this.money.transform(amount) })
          );
          this.closed.emit();
        },
        error: (err) => {
          this.submitting.set(false);
          this.error.set(apiErrorMessage(err, this.i18n));
        }
      });
  }

  protected cancel(): void {
    if (!this.submitting()) this.closed.emit();
  }
}
