// يقرأ المبلغ كما يكتبه المستخدم: يقبل الأرقام العربية (٠-٩) والفاصلة العربية، وحتى 3 خانات عشرية
export function parseAmount(raw: unknown): number | null {
  if (raw === null || raw === undefined) return null;
  let s = String(raw).trim();
  if (!s) return null;
  s = s
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٬\s]/g, '')
    .replace(/٫/g, '.')
    .replace(/،/g, ',');
  s = s.includes('.') ? s.replace(/,/g, '') : s.replace(/,/g, '.');
  if (!/^(\d+\.?\d{0,3}|\.\d{1,3})$/.test(s)) return null;
  return Number(s);
}

export const MAX_AMOUNT = 999_999_999.999;
