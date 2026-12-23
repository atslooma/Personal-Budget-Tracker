import { I18nService, Lang } from './i18n.service';

// اسم التصنيف: الافتراضي يُترجم حسب اللغة، والخاص يُعرض باسمه الإنجليزي في الواجهة الإنجليزية إن وُجد
export function categoryName(
  i18n: I18nService,
  name: string,
  defaultKey: string | null,
  nameEn?: string | null
): string {
  if (defaultKey) return i18n.t('cat_' + defaultKey);
  return i18n.lang() === 'en' && nameEn ? nameEn : name;
}

export function goalName(i18n: I18nService, name: string, defaultKey: string | null): string {
  return defaultKey ? i18n.t('goal_' + defaultKey) : name;
}

type CountKind = 'category' | 'transaction' | 'goal';

// صيغ العدد العربية: واحد، مثنى، 3–10 جمع، 11+ مفرد
const AR_FORMS: Record<CountKind, [string, string, string, string, string]> = {
  category: ['لا توجد فئات', 'فئة واحدة', 'فئتان', 'فئات', 'فئة'],
  transaction: ['لا توجد معاملات', 'معاملة واحدة', 'معاملتان', 'معاملات', 'معاملة'],
  goal: ['لا توجد أهداف', 'هدف واحد', 'هدفان', 'أهداف', 'هدفًا']
};
const EN_FORMS: Record<CountKind, [string, string]> = {
  category: ['category', 'categories'],
  transaction: ['transaction', 'transactions'],
  goal: ['goal', 'goals']
};

export function countLabel(lang: Lang, kind: CountKind, n: number): string {
  if (lang === 'en') return `${n} ${n === 1 ? EN_FORMS[kind][0] : EN_FORMS[kind][1]}`;
  const f = AR_FORMS[kind];
  if (n === 0) return f[0];
  if (n === 1) return f[1];
  if (n === 2) return f[2];
  return n <= 10 ? `${n} ${f[3]}` : `${n} ${f[4]}`;
}

// "ديسمبر 2026" / "December 2026" بأرقام لاتينية
export function monthLabel(lang: Lang, year: number, month: number): string {
  const locale = lang === 'ar' ? 'ar-u-nu-latn' : 'en-GB';
  return new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(new Date(year, month - 1, 1));
}

export function dateLabel(lang: Lang, ymd: string): string {
  const [y, m, d] = ymd.slice(0, 10).split('-').map(Number);
  const locale = lang === 'ar' ? 'ar-u-nu-latn' : 'en-GB';
  return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(y, m - 1, d));
}

// تاريخ اليوم بصيغة yyyy-MM-dd (حسب توقيت الجهاز)
export function todayYmd(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
