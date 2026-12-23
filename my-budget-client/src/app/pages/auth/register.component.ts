import { Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { apiErrorMessage } from '../../shared/api-error';
import { EMPLOYMENT_STATUSES } from '../../shared/employment-statuses';
import { I18nService } from '../../shared/i18n.service';
import { IconComponent } from '../../shared/icon.component';
import { TPipe } from '../../shared/t.pipe';
import { ToastService } from '../../shared/toast.service';
import { LangSwitchComponent } from './lang-switch.component';
import { passwordRules, passwordsMatch } from './password-rules';

@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, RouterLink, IconComponent, TPipe, LangSwitchComponent],
  templateUrl: './register.component.html'
})
export class RegisterComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  protected readonly statuses = EMPLOYMENT_STATUSES;

  protected readonly form = this.fb.nonNullable.group(
    {
      fullName: ['', [Validators.required, Validators.maxLength(100)]],
      email: ['', [Validators.required, Validators.email, Validators.maxLength(256)]],
      password: ['', [Validators.required, passwordRules]],
      confirmPassword: ['', Validators.required],
      age: [null as number | null, [Validators.min(10), Validators.max(120)]],
      employmentStatus: [''],
      customJobTitle: ['', Validators.maxLength(100)]
    },
    { validators: passwordsMatch }
  );

  // "أخرى" تُظهر حقل المسمى الوظيفي وتجعله إلزاميًا
  protected readonly status = toSignal(this.form.controls.employmentStatus.valueChanges, { initialValue: '' });

  protected readonly submitting = signal(false);
  protected readonly submitted = signal(false);
  protected readonly showPassword = signal(false);
  protected readonly error = signal<string | null>(null);

  protected invalid(name: keyof typeof this.form.controls): boolean {
    const c = this.form.controls[name];
    const show = c.touched || this.submitted();
    if (name === 'confirmPassword') return show && (c.invalid || this.form.hasError('passwordMatch'));
    if (name === 'customJobTitle') return show && (c.invalid || this.customTitleMissing());
    return show && c.invalid;
  }

  protected customTitleMissing(): boolean {
    return this.status() === 'Other' && !this.form.controls.customJobTitle.value.trim();
  }

  protected submit(): void {
    this.submitted.set(true);
    this.error.set(null);
    if (this.form.invalid || this.customTitleMissing()) {
      this.error.set(this.i18n.t('err_fix_fields'));
      return;
    }

    const v = this.form.getRawValue();
    const status = v.employmentStatus || null;

    this.submitting.set(true);
    this.auth
      .register({
        fullName: v.fullName.trim(),
        email: v.email.trim(),
        password: v.password,
        age: v.age === null || (v.age as unknown) === '' ? null : Number(v.age),
        employmentStatus: status,
        customJobTitle: status === 'Other' ? v.customJobTitle.trim() : null
      })
      .subscribe({
        next: () => {
          this.submitting.set(false);
          this.toast.success(this.i18n.t('account_created', { name: v.fullName.trim() }));
          this.router.navigate(['/home']);
        },
        error: (err) => {
          this.submitting.set(false);
          this.error.set(apiErrorMessage(err, this.i18n));
        }
      });
  }
}
