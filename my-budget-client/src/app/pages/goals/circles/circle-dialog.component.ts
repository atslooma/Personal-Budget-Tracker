import { Component, ElementRef, computed, effect, inject, input, output, signal, viewChild } from '@angular/core';
import { FormArray, FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { SavingsCircleApi } from '../../../core/api.services';
import { SaveCircleRequest, SavingsCircleDetails } from '../../../core/models';
import { MAX_AMOUNT, parseAmount } from '../../../shared/amount';
import { apiErrorMessage } from '../../../shared/api-error';
import { I18nService } from '../../../shared/i18n.service';
import { IconComponent } from '../../../shared/icon.component';
import { MoneyPipe } from '../../../shared/money.pipe';
import { TPipe } from '../../../shared/t.pipe';
import { ToastService } from '../../../shared/toast.service';

const PHONE = /^\+?\d{7,15}$/;

interface MemberForm {
  id: number | null;
  name: string;
  phone: string;
  isMe: boolean;
  locked: boolean;
}

// إنشاء جمعية أو تعديلها مع أعضائها (ترتيب القائمة = ترتيب الاستلام)
@Component({
  selector: 'app-circle-dialog',
  imports: [ReactiveFormsModule, IconComponent, TPipe, MoneyPipe],
  templateUrl: './circle-dialog.component.html',
  host: { '(document:keydown.escape)': 'cancel()' }
})
export class CircleDialogComponent {
  private readonly api = inject(SavingsCircleApi);
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);
  private readonly nameInput = viewChild<ElementRef<HTMLInputElement>>('nameInput');

  readonly circle = input<SavingsCircleDetails | null>(null);
  readonly closed = output<void>();
  readonly saved = output<SavingsCircleDetails>();

  protected readonly submitting = signal(false);
  protected readonly submitted = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly structureLocked = computed(() => this.circle()?.isStructureLocked ?? false);

  protected readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(100)]],
    monthlyAmount: [''],
    startMonth: [''],
    paymentDueDay: [27],
    gracePeriodDays: [7],
    members: this.fb.array<FormGroup>([])
  });

  // لتحديث المعاينة مع كل تغيير
  private readonly formVersion = signal(0);

  protected readonly payoutPreview = computed(() => {
    this.formVersion();
    const monthly = parseAmount(this.form.controls.monthlyAmount.value);
    const count = this.members.length;
    return monthly && monthly > 0 && count > 0 ? { monthly, count, total: monthly * count } : null;
  });

  constructor() {
    this.form.valueChanges.subscribe(() => this.formVersion.update((v) => v + 1));
    effect(() => {
      const c = this.circle();
      this.members.clear();
      if (c) {
        this.form.reset({
          name: c.name,
          monthlyAmount: String(c.monthlyAmount),
          startMonth: c.startMonth.slice(0, 7),
          paymentDueDay: c.paymentDueDay,
          gracePeriodDays: c.gracePeriodDays
        });
        for (const m of [...c.members].sort((a, b) => a.payoutOrder - b.payoutOrder)) {
          this.members.push(this.memberGroup({ id: m.id, name: m.name, phone: m.phoneNumber ?? '', isMe: m.isMe, locked: m.isLocked }));
        }
      } else {
        const now = new Date();
        this.form.reset({
          name: '',
          monthlyAmount: '',
          startMonth: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`,
          paymentDueDay: 27,
          gracePeriodDays: 7
        });
        this.members.push(this.memberGroup({ id: null, name: '', phone: '', isMe: true, locked: false }));
        this.members.push(this.memberGroup({ id: null, name: '', phone: '', isMe: false, locked: false }));
      }
      if (this.structureLocked()) {
        this.form.controls.monthlyAmount.disable();
        this.form.controls.startMonth.disable();
      } else {
        this.form.controls.monthlyAmount.enable();
        this.form.controls.startMonth.enable();
      }
      this.submitted.set(false);
      this.error.set(null);
      setTimeout(() => this.nameInput()?.nativeElement.focus());
    });
  }

  protected get members(): FormArray<FormGroup> {
    return this.form.controls.members;
  }

  private memberGroup(m: MemberForm): FormGroup {
    const g = this.fb.nonNullable.group({
      id: [m.id as number | null],
      name: [m.name, [Validators.maxLength(100)]],
      phone: [m.phone, [Validators.maxLength(20)]],
      isMe: [m.isMe],
      locked: [m.locked]
    });
    if (m.locked) g.disable();
    return g;
  }

  protected isLocked(i: number): boolean {
    return this.members.at(i).controls['locked'].value;
  }

  // لا يتحرك عضو مقفل، ولا يتجاوز عضو مقفلًا (أدوار المستلمين ثابتة)
  protected canMove(i: number, dir: -1 | 1): boolean {
    const j = i + dir;
    return j >= 0 && j < this.members.length && !this.isLocked(i) && !this.isLocked(j);
  }

  protected move(i: number, dir: -1 | 1): void {
    if (!this.canMove(i, dir)) return;
    const g = this.members.at(i);
    this.members.removeAt(i);
    this.members.insert(i + dir, g);
  }

  protected addMember(): void {
    this.members.push(this.memberGroup({ id: null, name: '', phone: '', isMe: false, locked: false }));
    setTimeout(() => document.getElementById(`mName${this.members.length - 1}`)?.focus());
  }

  protected removeMember(i: number): void {
    this.members.removeAt(i);
  }

  protected toggleMe(i: number): void {
    // عضو واحد فقط "أنا"
    const checked = this.members.at(i).controls['isMe'].value;
    if (checked) {
      this.members.controls.forEach((g, j) => {
        if (j !== i && !this.isLocked(j)) g.controls['isMe'].setValue(false);
      });
    }
  }

  private show(touched: boolean): boolean {
    return touched || this.submitted();
  }

  protected nameError(): string | null {
    const c = this.form.controls.name;
    if (!this.show(c.touched)) return null;
    return c.value.trim() ? null : 'err_required';
  }

  protected amountError(): string | null {
    const c = this.form.controls.monthlyAmount;
    if (c.disabled || !this.show(c.touched)) return null;
    if (!c.value.trim()) return 'err_required';
    const n = parseAmount(c.value);
    if (n === null || n <= 0) return 'err_amount';
    return n * Math.max(this.members.length, 1) > MAX_AMOUNT ? 'err_amount_big' : null;
  }

  protected startError(): string | null {
    const c = this.form.controls.startMonth;
    if (c.disabled || !this.show(c.touched)) return null;
    return c.value ? null : 'err_required';
  }

  protected dueError(): string | null {
    const c = this.form.controls.paymentDueDay;
    if (!this.show(c.touched)) return null;
    const v = Number(c.value);
    return Number.isInteger(v) && v >= 1 && v <= 28 ? null : 'err_due_day';
  }

  protected graceError(): string | null {
    const c = this.form.controls.gracePeriodDays;
    if (!this.show(c.touched)) return null;
    const v = Number(c.value);
    return Number.isInteger(v) && v >= 0 && v <= 30 ? null : 'err_grace';
  }

  protected memberNameError(i: number): string | null {
    const c = this.members.at(i).controls['name'];
    if (c.disabled || !this.show(c.touched)) return null;
    return String(c.value).trim() ? null : 'err_required';
  }

  protected memberPhoneError(i: number): string | null {
    const g = this.members.at(i);
    const c = g.controls['phone'];
    if (c.disabled || !this.show(c.touched)) return null;
    const v = String(c.value).replace(/[\s-]/g, '');
    if (!v) return g.controls['isMe'].value ? null : 'err_phone_required';
    return PHONE.test(v) ? null : 'err_phone';
  }

  protected membersError(): string | null {
    if (!this.submitted()) return null;
    if (this.members.length < 2) return 'err_min_members';
    return (this.members.getRawValue() as MemberForm[]).filter((m) => m.isMe).length > 1 ? 'err_one_me' : null;
  }

  private hasErrors(): boolean {
    if (this.nameError() || this.amountError() || this.startError() || this.dueError() || this.graceError() || this.membersError()) return true;
    return this.members.controls.some((_, i) => this.memberNameError(i) || this.memberPhoneError(i));
  }

  protected save(): void {
    this.submitted.set(true);
    this.error.set(null);
    if (this.hasErrors()) {
      setTimeout(() => document.querySelector<HTMLElement>('.sheet [aria-invalid="true"]')?.focus());
      return;
    }

    const v = this.form.getRawValue();
    const request: SaveCircleRequest = {
      name: v.name.trim(),
      monthlyAmount: parseAmount(v.monthlyAmount)!,
      startMonth: `${v.startMonth}-01`,
      paymentDueDay: Number(v.paymentDueDay),
      gracePeriodDays: Number(v.gracePeriodDays),
      members: (this.members.getRawValue() as MemberForm[]).map((m, i) => ({
        id: m.id,
        name: String(m.name).trim(),
        phoneNumber: String(m.phone).replace(/[\s-]/g, '') || null,
        payoutOrder: i + 1,
        isMe: m.isMe
      }))
    };

    const c = this.circle();
    this.submitting.set(true);
    (c ? this.api.update(c.id, request) : this.api.create(request)).subscribe({
      next: (result) => {
        this.submitting.set(false);
        this.toast.success(this.i18n.t(c ? 'toast_circle_updated' : 'toast_circle_added'));
        this.saved.emit(result);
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
