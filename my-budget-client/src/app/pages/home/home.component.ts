import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DashboardApi, DataChangedService } from '../../core/api.services';
import { Dashboard } from '../../core/models';
import { apiErrorMessage } from '../../shared/api-error';
import { categoryName, countLabel, goalName, monthLabel } from '../../shared/format';
import { I18nService } from '../../shared/i18n.service';
import { IconComponent } from '../../shared/icon.component';
import { MoneyPipe } from '../../shared/money.pipe';
import { TPipe } from '../../shared/t.pipe';
import { TransactionDialogService } from '../../shared/transaction-dialog.service';

interface MonthOption {
  value: string; // "2026-12"
  year: number;
  month: number;
}

@Component({
  selector: 'app-home',
  imports: [RouterLink, IconComponent, MoneyPipe, TPipe],
  templateUrl: './home.component.html'
})
export class HomeComponent {
  private readonly api = inject(DashboardApi);
  private readonly changed = inject(DataChangedService);
  private readonly txDialog = inject(TransactionDialogService);
  protected readonly i18n = inject(I18nService);

  protected readonly data = signal<Dashboard | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);

  // اختيار الشهر: الشهر الحالي وآخر 11 شهرًا
  protected readonly monthOptions: MonthOption[] = (() => {
    const now = new Date();
    return Array.from({ length: 12 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const month = d.getMonth() + 1;
      return { value: `${d.getFullYear()}-${String(month).padStart(2, '0')}`, year: d.getFullYear(), month };
    });
  })();
  protected readonly selectedMonth = signal<MonthOption>(this.monthOptions[0]);

  protected readonly comparison = computed(() => {
    const p = this.data()?.monthly.expenseChangePercent;
    if (p === null || p === undefined) return null;
    if (p === 0) return { key: 'cmp_same', p: 0, good: true };
    return p < 0 ? { key: 'cmp_less', p: Math.abs(p), good: true } : { key: 'cmp_more', p, good: false };
  });

  constructor() {
    // يعيد التحميل عند تغيير الشهر أو بعد أي إضافة/تعديل/حذف
    effect(() => {
      const m = this.selectedMonth();
      this.changed.version();
      untracked(() => this.load(m));
    });
  }

  protected monthText(o: MonthOption): string {
    return monthLabel(this.i18n.lang(), o.year, o.month);
  }

  protected onMonthChange(value: string): void {
    const option = this.monthOptions.find((o) => o.value === value);
    if (option) this.selectedMonth.set(option);
  }

  protected count(kind: 'category' | 'transaction' | 'goal', n: number): string {
    return countLabel(this.i18n.lang(), kind, n);
  }

  protected catName(name: string, key: string | null, nameEn: string | null): string {
    return categoryName(this.i18n, name, key, nameEn);
  }

  protected goalTitle(name: string, key: string | null): string {
    return goalName(this.i18n, name, key);
  }

  protected payoutMonth(iso: string): string {
    const [y, m] = iso.split('-').map(Number);
    return monthLabel(this.i18n.lang(), y, m);
  }

  protected addIncome(): void {
    this.txDialog.open({ type: 'Income' });
  }

  protected addExpense(): void {
    this.txDialog.open({ type: 'Expense' });
  }

  protected reload(): void {
    this.load(this.selectedMonth());
  }

  private load(m: MonthOption): void {
    // التحميل الأول فقط يظهر كحالة تحميل؛ التحديثات اللاحقة تُبقي الأرقام ظاهرة
    if (!this.data()) this.loading.set(true);
    this.error.set(null);
    this.api.get(m.year, m.month).subscribe({
      next: (d) => {
        this.data.set(d);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(apiErrorMessage(err, this.i18n));
      }
    });
  }
}
