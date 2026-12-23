import { Component, ElementRef, computed, effect, inject, input, output, signal, viewChild } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { CategoryApi } from '../../core/api.services';
import { Category, TransactionType } from '../../core/models';
import { apiErrorMessage } from '../../shared/api-error';
import { I18nService } from '../../shared/i18n.service';
import { IconComponent } from '../../shared/icon.component';
import { TPipe } from '../../shared/t.pipe';
import { ToastService } from '../../shared/toast.service';

// أيقونات الفئات (نفس قائمة التصميم المعتمد)
export const CATEGORY_ICONS = [
  '🍽️', '🛒', '🚗', '⛽', '💡', '🏠', '🛍️', '👕', '🩺', '💊', '🎬', '🎮', '📚', '🎓', '📱',
  '🐾', '☕', '✂️', '🧾', '🏋️', '🔧', '✈️', '💼', '💻', '🏦', '📈', '🤝', '✨', '🛠️', '💰', '🎁', '🏷️'
];

@Component({
  selector: 'app-category-dialog',
  imports: [ReactiveFormsModule, IconComponent, TPipe],
  templateUrl: './category-dialog.component.html',
  host: { '(document:keydown.escape)': 'cancel()' }
})
export class CategoryDialogComponent {
  private readonly api = inject(CategoryApi);
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);
  private readonly nameInput = viewChild<ElementRef<HTMLInputElement>>('nameInput');

  // category = null → إضافة؛ وإلا تعديل
  readonly category = input<Category | null>(null);
  readonly defaultType = input<TransactionType>('Expense');
  readonly closed = output<void>();

  protected readonly icons = CATEGORY_ICONS;
  protected readonly type = signal<TransactionType>('Expense');
  protected readonly icon = signal('🏷️');
  protected readonly submitting = signal(false);
  protected readonly submitted = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(100)]],
    nameEn: ['', Validators.maxLength(100)]
  });

  // للفئات الافتراضية: الاسمان المترجمان كما يُعرضان حاليًا (لمعرفة هل غيّرهما المستخدم)
  private defaultNames: { ar: string; en: string } | null = null;

  protected readonly isEdit = computed(() => this.category() !== null);
  // لا يمكن تغيير نوع فئة مستخدمة في معاملات
  protected readonly typeLocked = computed(() => (this.category()?.transactionCount ?? 0) > 0);

  constructor() {
    effect(() => {
      const c = this.category();
      this.type.set(c?.type ?? this.defaultType());
      this.icon.set(c?.icon ?? '🏷️');
      this.defaultNames = c?.defaultKey
        ? { ar: this.i18n.tIn('ar', 'cat_' + c.defaultKey), en: this.i18n.tIn('en', 'cat_' + c.defaultKey) }
        : null;
      this.form.reset({
        name: this.defaultNames ? this.defaultNames.ar : (c?.name ?? ''),
        nameEn: this.defaultNames ? this.defaultNames.en : (c?.nameEn ?? '')
      });
      setTimeout(() => this.nameInput()?.nativeElement.focus());
    });
  }

  protected setType(t: TransactionType): void {
    if (!this.typeLocked()) this.type.set(t);
  }

  protected nameEnError(): boolean {
    const c = this.form.controls.nameEn;
    return (c.touched || this.submitted()) && c.hasError('maxlength');
  }

  protected nameError(): string | null {
    const c = this.form.controls.name;
    if (!(c.touched || this.submitted())) return null;
    if (!c.value.trim()) return 'err_required';
    return c.hasError('maxlength') ? 'err_max' : null;
  }

  protected save(): void {
    this.submitted.set(true);
    this.error.set(null);
    const typed = this.form.controls.name.value.trim();
    const typedEn = this.form.controls.nameEn.value.trim();
    if (!typed || this.form.invalid) return;

    const existing = this.category();
    // فئة افتراضية لم يغيّر المستخدم اسميها: نرسل الاسم الأصلي حتى تبقى مترجمة تلقائيًا
    const keepDefault = !!this.defaultNames && typed === this.defaultNames.ar && typedEn === this.defaultNames.en;
    const request = {
      name: keepDefault ? existing!.name : typed,
      nameEn: keepDefault ? null : typedEn || null,
      type: this.type(),
      icon: this.icon()
    };

    this.submitting.set(true);
    const call = existing ? this.api.update(existing.id, request) : this.api.create(request);
    call.subscribe({
      next: () => {
        this.submitting.set(false);
        this.toast.success(this.i18n.t(existing ? 'toast_cat_updated' : 'toast_cat_added'));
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
