import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

// نفس شروط ASP.NET Identity: 6 أحرف على الأقل + حرف كبير + حرف صغير + رقم + رمز
export const passwordRules: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const v = (control.value as string) ?? '';
  if (!v) return null;
  const ok = v.length >= 6 && /[A-Z]/.test(v) && /[a-z]/.test(v) && /\d/.test(v) && /[^A-Za-z0-9]/.test(v);
  return ok ? null : { passwordRules: true };
};

// تطابق كلمة المرور وتأكيدها
export const passwordsMatch: ValidatorFn = (group: AbstractControl): ValidationErrors | null => {
  const p = group.get('password')?.value;
  const c = group.get('confirmPassword')?.value;
  return p && c && p !== c ? { passwordMatch: true } : null;
};
