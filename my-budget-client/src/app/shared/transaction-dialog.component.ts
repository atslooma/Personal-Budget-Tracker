import { Component, DOCUMENT, ElementRef, computed, effect, inject, signal, viewChild } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { CategoryApi, TransactionApi } from '../core/api.services';
import { Category, TransactionType } from '../core/models';
import { MAX_AMOUNT, parseAmount } from './amount';
import { apiErrorMessage } from './api-error';
import { categoryName, todayYmd } from './format';
import { I18nService } from './i18n.service';
import { IconComponent } from './icon.component';
import { MoneyPipe } from './money.pipe';
import { TPipe } from './t.pipe';
import { ToastService } from './toast.service';
import { TransactionDialogService } from './transaction-dialog.service';

@Component({
  selector: 'app-transaction-dialog',
  imports: [ReactiveFormsModule, IconComponent, TPipe],
  providers: [MoneyPipe],
  templateUrl: './transaction-dialog.component.html',
  host: { '(document:keydown.escape)': 'cancel()' }
})
export class TransactionDialogComponent {
  protected readonly dialog = inject(TransactionDialogService);
  protected readonly i18n = inject(I18nService);
  private readonly categoriesApi = inject(CategoryApi);
  private readonly transactionsApi = inject(TransactionApi);
  private readonly toast = inject(ToastService);
  private readonly money = inject(MoneyPipe);
  private readonly fb = inject(FormBuilder);
  private readonly document = inject(DOCUMENT);
  private readonly amountInput = viewChild<ElementRef<HTMLInputElement>>('amountInput');

  protected readonly today = todayYmd();
  protected readonly allCategories = signal<Category[]>([]);
  protected readonly loadingCategories = signal(false);
  protected readonly submitting = signal(false);
  protected readonly submitted = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly type = signal<TransactionType>('Expense');

  protected readonly form = this.fb.nonNullable.group({
    amount: ['', Validators.required],
    categoryId: ['', Validators.required],
    date: ['', Validators.required],
    description: ['', Validators.maxLength(250)]
  });

  protected readonly categories = computed(() => this.allCategories().filter((c) => c.type === this.type()));
  protected readonly isEdit = computed(() => !!this.dialog.state()?.transaction);
  protected readonly title = computed(() =>
    this.isEdit() ? 'edit_transaction' : this.type() === 'Income' ? 'add_income_title' : 'add_expense_title'
  );

  private lastFocus: HTMLElement | null = null;

  constructor() {
    // عند الفتح: تجهيز النموذج وتحميل الفئات
    effect(() => {
      const state = this.dialog.state();
      this.document.body.classList.toggle('lock', !!state);
      if (!state) return;

      this.lastFocus = this.document.activeElement as HTMLElement | null;
      const tx = state.transaction;
      this.type.set(tx?.type ?? state.type);
      this.submitted.set(false);
      this.error.set(null);
      this.form.reset({
        amount: tx ? String(tx.amount) : '',
        categoryId: tx ? String(tx.categoryId) : '',
        date: tx ? tx.date.slice(0, 10) : this.today,
        description: tx?.description ?? ''
      });
      this.loadCategories();
      setTimeout(() => this.amountInput()?.nativeElement.focus());
    });
  }

  protected displayName(c: Category): string {
    return categoryName(this.i18n, c.name, c.defaultKey, c.nameEn);
  }

  protected setType(type: TransactionType): void {
    if (type === this.type()) return;
    this.type.set(type);
    this.form.controls.categoryId.setValue(''); // الفئة يجب أن تطابق النوع
  }

  // ===== التحقق =====
  protected amountError(): string | null {
    const raw = this.form.controls.amount.value;
    if (!raw.trim()) return 'err_required';
    const n = parseAmount(raw);
    if (n === null || n <= 0) return 'err_amount';
    if (n > MAX_AMOUNT) return 'err_amount_big';
    return null;
  }

  protected dateError(): string | null {
    const d = this.form.controls.date.value;
    if (!d) return 'err_date';
    if (d > this.today) return 'err_date_future';
    return null;
  }

  protected show(field: 'amount' | 'categoryId' | 'date'): boolean {
    return this.submitted() || this.form.controls[field].touched;
  }

  protected save(): void {
    this.submitted.set(true);
    this.error.set(null);
    const amount = parseAmount(this.form.controls.amount.value);
    if (this.amountError() || this.dateError() || this.form.invalid || amount === null) return;

    const state = this.dialog.state();
    if (!state) return;
    const v = this.form.getRawValue();
    const request = {
      amount,
      type: this.type(),
      description: v.description.trim(),
      date: v.date,
      categoryId: Number(v.categoryId)
    };

    this.submitting.set(true);
    const call = state.transaction
      ? this.transactionsApi.update(state.transaction.id, request)
      : this.transactionsApi.create(request);

    call.subscribe({
      next: () => {
        this.submitting.set(false);
        const formatted = this.money.transform(amount);
        this.toast.success(
          state.transaction
            ? this.i18n.t('toast_tx_updated')
            : this.i18n.t(request.type === 'Income' ? 'toast_income_added' : 'toast_expense_added', { amount: formatted })
        );
        this.close();
      },
      error: (err) => {
        this.submitting.set(false);
        this.error.set(apiErrorMessage(err, this.i18n));
      }
    });
  }

  protected cancel(): void {
    if (this.dialog.state() && !this.submitting()) this.close();
  }

  private close(): void {
    this.dialog.close();
    this.lastFocus?.focus?.();
    this.lastFocus = null;
  }

  private loadCategories(): void {
    this.loadingCategories.set(true);
    this.categoriesApi.list().subscribe({
      next: (list) => {
        this.allCategories.set(list);
        this.loadingCategories.set(false);
      },
      error: (err) => {
        this.loadingCategories.set(false);
        this.error.set(apiErrorMessage(err, this.i18n));
      }
    });
  }
}
