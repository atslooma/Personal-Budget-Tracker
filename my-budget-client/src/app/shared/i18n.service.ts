import { DOCUMENT } from '@angular/common';
import { Injectable, effect, inject, signal } from '@angular/core';
import { TRANSLATIONS, TranslationKey } from './translations';

export type Lang = 'ar' | 'en';
const LANG_KEY = 'mybudget.lang';

function readLang(): Lang {
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (saved === 'ar' || saved === 'en') return saved;
  } catch {}
  return 'ar';
}

// خدمة الترجمة: تغيّر اللغة واتجاه الصفحة (RTL/LTR) فورًا وتحفظ الاختيار
@Injectable({ providedIn: 'root' })
export class I18nService {
  private readonly document = inject(DOCUMENT);
  readonly lang = signal<Lang>(readLang());

  constructor() {
    effect(() => {
      const lang = this.lang();
      const html = this.document.documentElement;
      html.lang = lang;
      html.dir = lang === 'ar' ? 'rtl' : 'ltr';
      this.document.title = TRANSLATIONS.appName[lang];
      try {
        localStorage.setItem(LANG_KEY, lang);
      } catch {}
    });
  }

  setLang(lang: Lang): void {
    this.lang.set(lang);
  }

  t(key: TranslationKey | string, params?: Record<string, string | number>): string {
    return this.tIn(this.lang(), key, params);
  }

  // ترجمة بلغة محددة (بغض النظر عن لغة الواجهة الحالية)
  tIn(lang: Lang, key: TranslationKey | string, params?: Record<string, string | number>): string {
    const entry = (TRANSLATIONS as Record<string, { en: string; ar: string }>)[key];
    let text = entry ? entry[lang] : key;
    if (params) {
      text = text.replace(/\{(\w+)\}/g, (m, name) => (params[name] !== undefined ? String(params[name]) : m));
    }
    return text;
  }
}
