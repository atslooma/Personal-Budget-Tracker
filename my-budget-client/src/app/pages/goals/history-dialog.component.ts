import { Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { SavingsGoalApi } from '../../core/api.services';
import { GoalContribution, SavingsGoal, SavingsGoalDetails } from '../../core/models';
import { apiErrorMessage } from '../../shared/api-error';
import { ConfirmService } from '../../shared/confirm.service';
import { dateLabel, goalName } from '../../shared/format';
import { I18nService } from '../../shared/i18n.service';
import { IconComponent } from '../../shared/icon.component';
import { MoneyPipe } from '../../shared/money.pipe';
import { TPipe } from '../../shared/t.pipe';
import { ToastService } from '../../shared/toast.service';

// سجل الإيداعات والسحوبات لهدف واحد، مع حذف حركة مسجلة بالخطأ
@Component({
  selector: 'app-history-dialog',
  imports: [IconComponent, TPipe, MoneyPipe],
  providers: [MoneyPipe],
  templateUrl: './history-dialog.component.html',
  host: { '(document:keydown.escape)': 'onEscape()' }
})
export class HistoryDialogComponent {
  private readonly api = inject(SavingsGoalApi);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);
  private readonly money = inject(MoneyPipe);
  protected readonly i18n = inject(I18nService);

  readonly goal = input.required<SavingsGoal>();
  readonly closed = output<void>();

  protected readonly details = signal<SavingsGoalDetails | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);

  protected readonly title = computed(() =>
    this.i18n.t('history_title', { name: goalName(this.i18n, this.goal().name, this.goal().defaultKey) })
  );

  constructor() {
    effect(() => this.load(this.goal().id));
  }

  protected date(c: GoalContribution): string {
    return dateLabel(this.i18n.lang(), c.date);
  }

  protected async remove(c: GoalContribution): Promise<void> {
    const ok = await this.confirm.ask({
      title: this.i18n.t('del_contrib_title'),
      body: `${this.i18n.t(c.type === 'Deposit' ? 'deposit' : 'withdraw')} · ${this.money.transform(Math.abs(c.amount))}`,
      confirmText: this.i18n.t('delete')
    });
    if (!ok) return;
    this.api.deleteContribution(this.goal().id, c.id).subscribe({
      next: (d) => {
        this.details.set(d);
        this.toast.success(this.i18n.t('toast_contrib_deleted'));
      },
      error: (err) => this.toast.error(apiErrorMessage(err, this.i18n))
    });
  }

  protected onEscape(): void {
    // لا نغلق السجل إذا كانت نافذة التأكيد هي المفتوحة فوقه
    if (!this.confirm.state()) this.closed.emit();
  }

  private load(id: number): void {
    this.loading.set(true);
    this.api.get(id).subscribe({
      next: (d) => {
        this.details.set(d);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(apiErrorMessage(err, this.i18n));
      }
    });
  }
}
