import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { DataChangedService, TransactionApi } from '../../core/api.services';
import { Transaction, TransactionType } from '../../core/models';
import { apiErrorMessage } from '../../shared/api-error';
import { ConfirmService } from '../../shared/confirm.service';
import { categoryName, countLabel, dateLabel } from '../../shared/format';
import { I18nService } from '../../shared/i18n.service';
import { IconComponent } from '../../shared/icon.component';
import { MoneyPipe } from '../../shared/money.pipe';
import { TPipe } from '../../shared/t.pipe';
import { ToastService } from '../../shared/toast.service';
import { TransactionDialogService } from '../../shared/transaction-dialog.service';

type Filter = 'all' | TransactionType;
type Sort = 'date-desc' | 'date-asc' | 'amount-desc' | 'amount-asc';

@Component({
  selector: 'app-transactions',
  imports: [IconComponent, MoneyPipe, TPipe],
  providers: [MoneyPipe],
  templateUrl: './transactions.component.html'
})
export class TransactionsComponent {
  private readonly api = inject(TransactionApi);
  private readonly changed = inject(DataChangedService);
  private readonly txDialog = inject(TransactionDialogService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);
  private readonly money = inject(MoneyPipe);
  protected readonly i18n = inject(I18nService);

  protected readonly all = signal<Transaction[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);

  protected readonly search = signal('');
  protected readonly filter = signal<Filter>('all');
  protected readonly sort = signal<Sort>('date-desc');

  protected readonly filters: { value: Filter; label: string }[] = [
    { value: 'all', label: 'filter_all' },
    { value: 'Income', label: 'filter_income' },
    { value: 'Expense', label: 'filter_expense' }
  ];
  protected readonly sorts: { value: Sort; label: string }[] = [
    { value: 'date-desc', label: 'sort_date_desc' },
    { value: 'date-asc', label: 'sort_date_asc' },
    { value: 'amount-desc', label: 'sort_amount_desc' },
    { value: 'amount-asc', label: 'sort_amount_asc' }
  ];

  // البحث والتصفية والترتيب فوريًا في الواجهة
  protected readonly visible = computed(() => {
    const q = this.normalize(this.search());
    const f = this.filter();
    const list = this.all().filter((t) => (f === 'all' || t.type === f) && (!q || this.haystack(t).includes(q)));

    const s = this.sort();
    return list.sort((a, b) => {
      if (s === 'amount-desc') return b.amount - a.amount || b.id - a.id;
      if (s === 'amount-asc') return a.amount - b.amount || b.id - a.id;
      const d = a.date.localeCompare(b.date) || a.id - b.id;
      return s === 'date-asc' ? d : -d;
    });
  });

  protected readonly hasFilters = computed(() => this.search().trim() !== '' || this.filter() !== 'all');

  constructor() {
    effect(() => {
      this.changed.version();
      untracked(() => this.load());
    });
  }

  protected catName(t: Transaction): string {
    return categoryName(this.i18n, t.categoryName, t.categoryDefaultKey, t.categoryNameEn);
  }

  protected title(t: Transaction): string {
    return t.description || this.catName(t);
  }

  protected date(t: Transaction): string {
    return dateLabel(this.i18n.lang(), t.date);
  }

  protected count(n: number): string {
    return countLabel(this.i18n.lang(), 'transaction', n);
  }

  protected onSearch(value: string): void {
    this.search.set(value);
  }

  protected onSort(value: string): void {
    this.sort.set(value as Sort);
  }

  protected clearFilters(): void {
    this.search.set('');
    this.filter.set('all');
  }

  protected add(): void {
    this.txDialog.open({ type: this.filter() === 'Income' ? 'Income' : 'Expense' });
  }

  protected edit(t: Transaction): void {
    this.txDialog.open({ type: t.type, transaction: t });
  }

  protected async remove(t: Transaction): Promise<void> {
    const ok = await this.confirm.ask({
      title: this.i18n.t('del_tx_title'),
      body: this.i18n.t('del_tx_body', { desc: this.title(t), amount: this.money.transform(t.amount) }),
      confirmText: this.i18n.t('delete')
    });
    if (!ok) return;
    this.api.delete(t.id).subscribe({
      next: () => this.toast.success(this.i18n.t('toast_tx_deleted')),
      error: (err) => this.toast.error(apiErrorMessage(err, this.i18n))
    });
  }

  protected load(): void {
    this.error.set(null);
    this.api.list().subscribe({
      next: (list) => {
        this.all.set(list);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(apiErrorMessage(err, this.i18n));
      }
    });
  }

  // نص البحث: الوصف + اسم الفئة باللغتين + المبلغ + التاريخ
  private haystack(t: Transaction): string {
    const names = t.categoryDefaultKey
      ? [this.i18n.tIn('ar', 'cat_' + t.categoryDefaultKey), this.i18n.tIn('en', 'cat_' + t.categoryDefaultKey)]
      : [t.categoryName, t.categoryNameEn ?? ''];
    return this.normalize([t.description, ...names, t.amount.toFixed(3), t.date.slice(0, 10)].join(' '));
  }

  // توحيد النص للبحث: أحرف صغيرة، وأرقام عربية → لاتينية، وتوحيد الألف والتاء المربوطة والياء
  private normalize(s: string): string {
    return s
      .toLowerCase()
      .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
      .replace(/[أإآ]/g, 'ا')
      .replace(/ة/g, 'ه')
      .replace(/ى/g, 'ي')
      .trim();
  }
}
