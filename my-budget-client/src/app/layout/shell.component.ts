import { Component, ElementRef, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { AuthService } from '../core/auth.service';
import { ConfirmService } from '../shared/confirm.service';
import { I18nService, Lang } from '../shared/i18n.service';
import { IconComponent, IconName } from '../shared/icon.component';
import { initials } from '../shared/initials';
import { PrivacyService } from '../shared/privacy.service';
import { TPipe } from '../shared/t.pipe';
import { ToastService } from '../shared/toast.service';

interface NavItem {
  path: string;
  label: string;
  icon: IconName;
}

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, IconComponent, TPipe],
  templateUrl: './shell.component.html',
  host: {
    '(document:click)': 'onDocumentClick($event)',
    '(document:keydown.escape)': 'menuOpen.set(false)'
  }
})
export class ShellComponent {
  protected readonly auth = inject(AuthService);
  protected readonly i18n = inject(I18nService);
  protected readonly privacy = inject(PrivacyService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly host = inject(ElementRef<HTMLElement>);

  // ترتيب القائمة كما هو مطلوب بالضبط
  protected readonly navItems: NavItem[] = [
    { path: '/home', label: 'nav_home', icon: 'home' },
    { path: '/categories', label: 'nav_categories', icon: 'grid' },
    { path: '/transactions', label: 'nav_transactions', icon: 'swap' },
    { path: '/goals', label: 'nav_goals', icon: 'target' },
    { path: '/profile', label: 'nav_profile', icon: 'user' }
  ];

  protected readonly menuOpen = signal(false);
  protected readonly initials = computed(() => initials(this.auth.profile()?.fullName));

  // عنوان الصفحة الحالية من بيانات المسار (data.titleKey)
  protected readonly titleKey = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      map(() => this.currentTitleKey())
    ),
    { initialValue: this.currentTitleKey() }
  );

  constructor() {
    if (!this.auth.profile()) {
      this.auth.loadProfile().subscribe({ error: () => {} });
    }
  }

  protected setLang(lang: Lang): void {
    this.i18n.setLang(lang);
  }

  protected toggleMenu(event: Event): void {
    event.stopPropagation();
    this.menuOpen.update((v) => !v);
  }

  protected onDocumentClick(event: Event): void {
    if (this.menuOpen() && !this.host.nativeElement.querySelector('.user-menu')?.contains(event.target as Node)) {
      this.menuOpen.set(false);
    }
  }

  protected goToProfile(): void {
    this.menuOpen.set(false);
    this.router.navigate(['/profile']);
  }

  protected async signOut(): Promise<void> {
    this.menuOpen.set(false);
    const ok = await this.confirm.ask({
      title: this.i18n.t('sign_out_title'),
      body: this.i18n.t('sign_out_body'),
      confirmText: this.i18n.t('sign_out'),
      danger: false
    });
    if (!ok) return;
    this.auth.logout();
    this.toast.success(this.i18n.t('signed_out'));
    this.router.navigate(['/login']);
  }

  // يقرأ عنوان الصفحة من حالة التوجيه الحالية (آمن حتى قبل اكتمال أول تنقل)
  private currentTitleKey(): string {
    let snapshot = this.router.routerState.snapshot.root;
    while (snapshot.firstChild) snapshot = snapshot.firstChild;
    return (snapshot.data?.['titleKey'] as string | undefined) ?? 'appName';
  }
}
