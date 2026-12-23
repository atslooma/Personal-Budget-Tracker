import { Pipe, PipeTransform, inject } from '@angular/core';
import { PrivacyService } from './privacy.service';

const formatter = new Intl.NumberFormat('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 });

// تنسيق المبالغ بالريال العماني (3 خانات للبيسة): OMR 1,250.500
// options.sign = true يضيف + أو − قبل المبلغ
@Pipe({ name: 'money', pure: false })
export class MoneyPipe implements PipeTransform {
  private readonly privacy = inject(PrivacyService);

  transform(value: number | null | undefined, options?: { sign?: boolean }): string {
    if (this.privacy.hidden()) return 'OMR ••••••';
    const n = value ?? 0;
    const sign = options?.sign ? (n > 0 ? '+ ' : n < 0 ? '− ' : '') : n < 0 ? '−' : '';
    return `${sign}OMR ${formatter.format(Math.abs(n))}`;
  }
}
