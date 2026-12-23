import { Pipe, PipeTransform, inject } from '@angular/core';
import { I18nService } from './i18n.service';

// الاستخدام: {{ 'nav_home' | t }} أو {{ 'welcome_toast' | t: { name: 'سارة' } }}
// غير نقي (pure: false) حتى يتحدث النص فور تغيير اللغة
@Pipe({ name: 't', pure: false })
export class TPipe implements PipeTransform {
  private readonly i18n = inject(I18nService);
  transform(key: string, params?: Record<string, string | number>): string {
    return this.i18n.t(key, params);
  }
}
