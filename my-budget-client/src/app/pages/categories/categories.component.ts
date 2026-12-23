import { Component, DOCUMENT, computed, effect, inject, signal, untracked } from '@angular/core';
import { CategoryApi, DataChangedService } from '../../core/api.services';
import { Category, TransactionType } from '../../core/models';
import { apiErrorMessage } from '../../shared/api-error';
import { ConfirmService } from '../../shared/confirm.service';
import { categoryName, countLabel } from '../../shared/format';
import { I18nService } from '../../shared/i18n.service';
import { IconComponent } from '../../shared/icon.component';
import { TPipe } from '../../shared/t.pipe';
import { ToastService } from '../../shared/toast.service';
import { CategoryDialogComponent } from './category-dialog.component';

interface DialogState {
  category: Category | null;
  type: TransactionType;
}

@Component({
  selector: 'app-categories',
  imports: [IconComponent, TPipe, CategoryDialogComponent],
  templateUrl: './categories.component.html'
})
export class CategoriesComponent {
  private readonly api = inject(CategoryApi);
  private readonly changed = inject(DataChangedService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);
  private readonly document = inject(DOCUMENT);
  protected readonly i18n = inject(I18nService);

  protected readonly categories = signal<Category[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly dialog = signal<DialogState | null>(null);

  // المصروفات أولًا كما في التصميم
  protected readonly groups = computed(() => [
    { type: 'Expense' as TransactionType, title: 'cat_expense_group', items: this.sorted('Expense') },
    { type: 'Income' as TransactionType, title: 'cat_income_group', items: this.sorted('Income') }
  ]);

  constructor() {
    effect(() => {
      this.changed.version();
      untracked(() => this.load());
    });
    effect(() => this.document.body.classList.toggle('lock', this.dialog() !== null));
  }

  protected name(c: Category): string {
    return categoryName(this.i18n, c.name, c.defaultKey, c.nameEn);
  }

  protected usage(c: Category): string {
    return c.transactionCount === 0
      ? this.i18n.t('cat_unused')
      : this.i18n.t('cat_used_in', { count: countLabel(this.i18n.lang(), 'transaction', c.transactionCount) });
  }

  protected openAdd(type: TransactionType = 'Expense'): void {
    this.dialog.set({ category: null, type });
  }

  protected openEdit(c: Category): void {
    this.dialog.set({ category: c, type: c.type });
  }

  protected async remove(c: Category): Promise<void> {
    if (c.transactionCount > 0) return;
    const ok = await this.confirm.ask({
      title: this.i18n.t('del_cat_title', { name: this.name(c) }),
      body: this.i18n.t('del_irreversible'),
      confirmText: this.i18n.t('delete')
    });
    if (!ok) return;
    this.api.delete(c.id).subscribe({
      next: () => this.toast.success(this.i18n.t('toast_cat_deleted')),
      error: (err) => this.toast.error(apiErrorMessage(err, this.i18n))
    });
  }

  protected load(): void {
    this.error.set(null);
    this.api.list().subscribe({
      next: (list) => {
        this.categories.set(list);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(apiErrorMessage(err, this.i18n));
      }
    });
  }

  private sorted(type: TransactionType): Category[] {
    const locale = this.i18n.lang();
    return this.categories()
      .filter((c) => c.type === type)
      .sort((a, b) => this.name(a).localeCompare(this.name(b), locale));
  }
}
