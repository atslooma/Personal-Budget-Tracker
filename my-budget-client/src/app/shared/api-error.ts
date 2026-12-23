import { HttpErrorResponse } from '@angular/common/http';
import { I18nService } from './i18n.service';

// رسائل الـ Backend المعروفة → مفاتيح ترجمة (تُستكمل مع كل صفحة)
const BACKEND_MESSAGES: Record<string, string> = {
  'Invalid email or password': 'err_login',
  'Date cannot be in the future': 'err_date_future',
  'Amount can have at most 3 decimal places': 'err_amount',
  'Amount must be greater than zero': 'err_amount',
  'Category type does not match transaction type': 'err_category_type',
  'Category not found': 'err_category_missing',
  'A category with the same name and type already exists': 'err_cat_dup',
  'Cannot change category type because it has transactions': 'cat_type_locked',
  'Cannot delete a category that has transactions': 'cat_in_use_hint',
  'Category name is required': 'err_required'
};

// أخطاء ASP.NET Identity عند التسجيل
const IDENTITY_CODES: Record<string, string> = {
  DuplicateUserName: 'err_email_taken',
  DuplicateEmail: 'err_email_taken',
  InvalidEmail: 'err_email',
  PasswordTooShort: 'err_password_rules',
  PasswordRequiresNonAlphanumeric: 'err_password_rules',
  PasswordRequiresDigit: 'err_password_rules',
  PasswordRequiresUpper: 'err_password_rules',
  PasswordRequiresLower: 'err_password_rules'
};

// يحوّل أي خطأ من الـ API إلى رسالة مفهومة بلغة الواجهة
export function apiErrorMessage(err: unknown, i18n: I18nService): string {
  if (!(err instanceof HttpErrorResponse)) return i18n.t('err_generic');
  if (err.status === 0) return i18n.t('err_network');

  let body: unknown = err.error;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      /* نص عادي */
    }
  }

  // [{ code, description }] من Identity
  if (Array.isArray(body)) {
    const keys = [...new Set(body.map((e: { code?: string }) => IDENTITY_CODES[e.code ?? ''] ?? 'err_generic'))];
    return keys.map((k) => i18n.t(k)).join(' ');
  }

  // رسالة نصية من الـ Controller
  if (typeof body === 'string' && body.trim()) {
    const key = BACKEND_MESSAGES[body.trim().replace(/\.$/, '')];
    return key ? i18n.t(key) : body;
  }

  // ProblemDetails / أخطاء التحقق
  if (body && typeof body === 'object' && 'errors' in body) return i18n.t('err_fix_fields');

  switch (err.status) {
    case 403: return i18n.t('err_forbidden');
    case 404: return i18n.t('err_not_found');
    case 500: return i18n.t('err_server');
    default: return i18n.t('err_generic');
  }
}
