import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { TPipe } from '../../shared/t.pipe';

// صفحة مؤقتة أثناء البناء (تُستبدل بالصفحة الحقيقية في المراحل القادمة)
@Component({
  selector: 'app-placeholder',
  imports: [TPipe],
  template: `
    <div class="page">
      <section class="card">
        <div class="empty">
          <div class="e-ico" aria-hidden="true">🛠️</div>
          <b>{{ titleKey | t }}</b>
          <p>{{ 'coming_soon' | t }}</p>
        </div>
      </section>
    </div>
  `
})
export class PlaceholderComponent {
  protected readonly titleKey = (inject(ActivatedRoute).snapshot.data['titleKey'] as string) ?? 'appName';
}
