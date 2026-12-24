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
  'Category name is required': 'err_required',
  'Goal name is required': 'err_required',
  'Target date cannot be in the past': 'err_target_date_past',
  'Target amount can have at most 3 decimal places': 'err_amount',
  'This suggested goal has already been started': 'err_goal_started',
  'Cannot delete this deposit because withdrawals depend on it': 'err_contrib_depends',
  'This savings circle is completed and can no longer be edited': 'err_circle_completed',
  "This month's payout has been received, so its payments are locked": 'err_month_locked',
  'Only the most recent payout can be undone': 'err_only_last_undo',
  'Only one member can be marked as you (IsMe)': 'err_one_me',
  'A savings circle must have between 2 and 50 members': 'err_min_members',
  'Monthly amount cannot be changed after payments or payouts have been recorded': 'structure_locked',
  'Start month cannot be changed after payments or payouts have been recorded': 'structure_locked',
  'Members cannot be added or removed after payments or payouts have been recorded': 'structure_locked'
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
    const text = body.trim().replace(/\.$/, '');
    const key = BACKEND_MESSAGES[text] ?? BACKEND_MESSAGES[text.split('. ')[0]] ??
      (text.startsWith('Cannot withdraw more than the saved amount') ? 'err_withdraw_too_much'
        : text.includes('must receive the payout first') ? 'err_turn_first'
        : text.includes('has received the payout and is locked') ? 'member_locked'
        : text.startsWith('Invalid phone number') ? 'err_phone'
        : text.startsWith('Phone number is required') ? 'err_phone_required'
        : undefined);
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
