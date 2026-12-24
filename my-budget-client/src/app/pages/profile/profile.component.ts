import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { apiErrorMessage } from '../../shared/api-error';
import { ConfirmService } from '../../shared/confirm.service';
import { EMPLOYMENT_STATUSES } from '../../shared/employment-statuses';
import { I18nService } from '../../shared/i18n.service';
import { IconComponent } from '../../shared/icon.component';
import { initials } from '../../shared/initials';
import { TPipe } from '../../shared/t.pipe';
import { ToastService } from '../../shared/toast.service';

@Component({
  selector: 'app-profile',
  imports: [ReactiveFormsModule, IconComponent, TPipe],
  templateUrl: './profile.component.html'
})
export class ProfileComponent {
  private readonly auth = inject(AuthService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);
  protected readonly i18n = inject(I18nService);

  protected readonly statuses = EMPLOYMENT_STATUSES;
  protected readonly profile = this.auth.profile;
  protected readonly initials = computed(() => initials(this.profile()?.fullName));
  protected readonly loading = signal(!this.auth.profile());
  protected readonly loadError = signal<string | null>(null);
  protected readonly editing = signal(false);
  protected readonly submitting = signal(false);
  protected readonly submitted = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly form = this.fb.nonNullable.group({
    fullName: ['', [Validators.required, Validators.maxLength(100)]],
    age: [null as number | null, [Validators.min(10), Validators.max(120)]],
    employmentStatus: [''],
    customJobTitle: ['', Validators.maxLength(100)]
  });
  protected readonly status = toSignal(this.form.controls.employmentStatus.valueChanges, { initialValue: '' });

  // المسمى المعروض: "أخرى" تعرض النص الذي كتبه المستخدم
  protected readonly jobLabel = computed(() => {
    const p = this.profile();
    if (!p?.employmentStatus) return null;
    return p.employmentStatus === 'Other' && p.customJobTitle ? p.customJobTitle : this.i18n.t('emp_' + p.employmentStatus);
  });

  constructor() {
    // نحدّث البيانات من الخادم عند فتح الصفحة
    this.reload();
  }

  protected reload(): void {
    this.loadError.set(null);
    this.auth.loadProfile().subscribe({
      next: () => this.loading.set(false),
      error: (err) => {
        this.loading.set(false);
        if (!this.profile()) this.loadError.set(apiErrorMessage(err, this.i18n));
      }
    });
  }

  protected startEdit(): void {
    const p = this.profile();
    if (!p) return;
    this.form.reset({
      fullName: p.fullName,
      age: p.age,
      employmentStatus: p.employmentStatus ?? '',
      customJobTitle: p.customJobTitle ?? ''
    });
    this.submitted.set(false);
    this.error.set(null);
    this.editing.set(true);
    setTimeout(() => document.getElementById('pName')?.focus());
  }

  protected cancelEdit(): void {
    if (this.submitting()) return;
    this.editing.set(false);
    setTimeout(() => document.getElementById('editProfileBtn')?.focus());
  }

  protected invalid(name: 'fullName' | 'age' | 'customJobTitle'): boolean {
    const c = this.form.controls[name];
    const show = c.touched || this.submitted();
    if (name === 'fullName') return show && !this.form.controls.fullName.value.trim();
    if (name === 'customJobTitle') return show && this.status() === 'Other' && !this.form.controls.customJobTitle.value.trim();
    return show && c.invalid;
  }

  protected save(): void {
    this.submitted.set(true);
    this.error.set(null);
    if (this.invalid('fullName') || this.invalid('age') || this.invalid('customJobTitle') || this.form.invalid) {
      setTimeout(() => document.querySelector<HTMLElement>('.profile-form [aria-invalid="true"]')?.focus());
      return;
    }
    const v = this.form.getRawValue();
    const status = v.employmentStatus || null;
    this.submitting.set(true);
    this.auth
      .updateProfile({
        fullName: v.fullName.trim(),
        age: v.age === null || (v.age as unknown) === '' ? null : Number(v.age),
        employmentStatus: status,
        customJobTitle: status === 'Other' ? v.customJobTitle.trim() : null
      })
      .subscribe({
        next: () => {
          this.submitting.set(false);
          this.editing.set(false);
          this.toast.success(this.i18n.t('toast_profile_saved'));
          setTimeout(() => document.getElementById('editProfileBtn')?.focus());
        },
        error: (err) => {
          this.submitting.set(false);
          this.error.set(apiErrorMessage(err, this.i18n));
        }
      });
  }

  protected async signOut(): Promise<void> {
    const ok = await this.confirm.ask({
      title: this.i18n.t('sign_out_title'),
      body: this.i18n.t('sign_out_body'),
      confirmText: this.i18n.t('sign_out'),
      danger: false
    });
    if (!ok) return;
    this.auth.logout();
    this.toast.success(this.i18n.t('signed_out'));
    this.router.navigate(['/login']);
  }
}
