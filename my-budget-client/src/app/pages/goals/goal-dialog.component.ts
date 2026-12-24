import { Component, ElementRef, computed, effect, inject, input, output, signal, viewChild } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { SavingsGoalApi } from '../../core/api.services';
import { SavingsGoal, SuggestedGoal } from '../../core/models';
import { MAX_AMOUNT, parseAmount } from '../../shared/amount';
import { apiErrorMessage } from '../../shared/api-error';
import { goalName, todayYmd } from '../../shared/format';
import { I18nService } from '../../shared/i18n.service';
import { IconComponent } from '../../shared/icon.component';
import { TPipe } from '../../shared/t.pipe';
import { ToastService } from '../../shared/toast.service';

// أيقونات الأهداف (نفس قائمة التصميم المعتمد)
export const GOAL_ICONS = ['✈️', '🎉', '💻', '🚗', '🏠', '🎓', '📱', '💍', '🏖️', '🛟', '📷', '🎮', '🎒', '🏕️', '🩺', '🎸', '🕋', '🎁', '🤲', '🎯'];

@Component({
  selector: 'app-goal-dialog',
  imports: [ReactiveFormsModule, IconComponent, TPipe],
  templateUrl: './goal-dialog.component.html',
  host: { '(document:keydown.escape)': 'cancel()' }
})
export class GoalDialogComponent {
  private readonly api = inject(SavingsGoalApi);
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);
  private readonly firstInput = viewChild<ElementRef<HTMLInputElement>>('firstInput');

  // goal → تعديل، suggestion → بدء هدف مقترح، لا شيء → هدف جديد
  readonly goal = input<SavingsGoal | null>(null);
  readonly suggestion = input<SuggestedGoal | null>(null);
  readonly closed = output<void>();

  protected readonly icons = GOAL_ICONS;
  protected readonly today = todayYmd();
  protected readonly icon = signal('🎯');
  protected readonly submitting = signal(false);
  protected readonly submitted = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly form = this.fb.nonNullable.group({
    name: ['', Validators.maxLength(100)],
    target: [''],
    targetDate: ['']
  });

  protected readonly isEdit = computed(() => this.goal() !== null);
  protected readonly isSuggestion = computed(() => this.suggestion() !== null);
  protected readonly title = computed(() => {
    const s = this.suggestion();
    if (s) return this.i18n.t('start_goal_title', { name: goalName(this.i18n, s.name, s.defaultKey) });
    return this.i18n.t(this.isEdit() ? 'edit_goal' : 'add_goal');
  });

  constructor() {
    effect(() => {
      const g = this.goal();
      const s = this.suggestion();
      this.icon.set(g?.icon ?? s?.icon ?? '🎯');
      this.form.reset({
        name: g ? goalName(this.i18n, g.name, g.defaultKey) : '',
        target: g ? String(g.targetAmount) : '',
        targetDate: g?.targetDate?.slice(0, 10) ?? ''
      });
      setTimeout(() => this.firstInput()?.nativeElement.focus());
    });
  }

  protected nameError(): string | null {
    if (this.isSuggestion()) return null;
    const c = this.form.controls.name;
    if (!(c.touched || this.submitted())) return null;
    if (!c.value.trim()) return 'err_required';
    return c.hasError('maxlength') ? 'err_max' : null;
  }

  protected targetError(): string | null {
    const c = this.form.controls.target;
    if (!(c.touched || this.submitted())) return null;
    if (!c.value.trim()) return 'err_required';
    const n = parseAmount(c.value);
    if (n === null || n <= 0) return 'err_amount';
    return n > MAX_AMOUNT ? 'err_amount_big' : null;
  }

  protected dateError(): string | null {
    const d = this.form.controls.targetDate.value;
    if (!d || !(this.form.controls.targetDate.touched || this.submitted())) return null;
    // عند التعديل: لا نرفض تاريخًا قديمًا لم يتغير
    if (this.goal()?.targetDate?.slice(0, 10) === d) return null;
    return d < this.today ? 'err_target_date_past' : null;
  }

  protected save(): void {
    this.submitted.set(true);
    this.error.set(null);
    if (this.nameError() || this.targetError() || this.dateError()) return;

    const g = this.goal();
    const s = this.suggestion();
    const typed = this.form.controls.name.value.trim();
    // هدف مقترح لم يُغيّر اسمه: نرسل الاسم الأصلي حتى يبقى مترجمًا
    const keepName = g?.defaultKey && typed === goalName(this.i18n, g.name, g.defaultKey);
    const request = {
      name: s ? null : keepName ? g!.name : typed,
      icon: this.icon(),
      targetAmount: parseAmount(this.form.controls.target.value)!,
      targetDate: this.form.controls.targetDate.value || null,
      defaultKey: s?.defaultKey ?? null
    };

    this.submitting.set(true);
    const call = g ? this.api.update(g.id, request) : this.api.create(request);
    call.subscribe({
      next: () => {
        this.submitting.set(false);
        this.toast.success(this.i18n.t(g ? 'toast_goal_updated' : 'toast_goal_added'));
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
