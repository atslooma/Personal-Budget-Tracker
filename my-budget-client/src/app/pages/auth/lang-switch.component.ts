import { Component, inject } from '@angular/core';
import { I18nService } from '../../shared/i18n.service';
import { TPipe } from '../../shared/t.pipe';

@Component({
  selector: 'app-lang-switch',
  imports: [TPipe],
  template: `
    <div class="seg" role="group" [attr.aria-label]="'language' | t">
      <button type="button" [attr.aria-pressed]="i18n.lang() === 'ar'" (click)="i18n.setLang('ar')">العربية</button>
      <button type="button" [attr.aria-pressed]="i18n.lang() === 'en'" (click)="i18n.setLang('en')" lang="en">English</button>
    </div>
  `
})
export class LangSwitchComponent {
  protected readonly i18n = inject(I18nService);
}
