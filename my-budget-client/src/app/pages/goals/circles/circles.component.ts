import { Component, DOCUMENT, computed, effect, inject, signal, untracked } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { DataChangedService, SavingsCircleApi } from '../../../core/api.services';
import {
  CircleMember, CircleMonth, SavingsCircleDetails, SavingsCircleSummary
} from '../../../core/models';
import { apiErrorMessage } from '../../../shared/api-error';
import { ConfirmService } from '../../../shared/confirm.service';
import { dateLabel, monthLabel } from '../../../shared/format';
import { I18nService } from '../../../shared/i18n.service';
import { IconComponent } from '../../../shared/icon.component';
import { MoneyPipe } from '../../../shared/money.pipe';
import { TPipe } from '../../../shared/t.pipe';
import { ToastService } from '../../../shared/toast.service';
import { CircleDateDialogComponent } from './circle-date-dialog.component';
import { CircleDialogComponent } from './circle-dialog.component';

type Action =
  | { kind: 'payment'; month: CircleMonth; memberId: number; memberName: string }
  | { kind: 'payout'; member: CircleMember; unpaid: string[] };

const STATUS_ICON: Record<string, string> = { Paid: '✅', Upcoming: '⏳', Grace: '⚠️', Late: '❌' };

@Component({
  selector: 'app-circles',
  imports: [IconComponent, TPipe, MoneyPipe, CircleDialogComponent, CircleDateDialogComponent],
  providers: [MoneyPipe],
  templateUrl: './circles.component.html'
})
export class CirclesComponent {
  private readonly api = inject(SavingsCircleApi);
  private readonly changed = inject(DataChangedService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);
  private readonly money = inject(MoneyPipe);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly document = inject(DOCUMENT);
  protected readonly i18n = inject(I18nService);

  protected readonly circles = signal<SavingsCircleSummary[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);

  // الجمعية المفتوحة تُحفظ في الرابط (?circle=1) ليعمل زر الرجوع في المتصفح
  protected readonly selectedId = signal<number | null>(null);
  protected readonly details = signal<SavingsCircleDetails | null>(null);
  protected readonly detailsLoading = signal(false);

  protected readonly editing = signal<{ circle: SavingsCircleDetails | null } | null>(null);
  protected readonly action = signal<Action | null>(null);
  protected readonly actionBusy = signal(false);
  protected readonly actionError = signal<string | null>(null);

  protected readonly statusIcon = STATUS_ICON;

  // صاحب الدور التالي (أول من لم يستلم) وآخر من استلم (يمكن التراجع عنه)
  protected readonly nextRecipientId = computed(() =>
    this.details()?.members.filter((m) => !m.payoutReceivedDate).sort((a, b) => a.payoutOrder - b.payoutOrder)[0]?.id ?? null
  );
  protected readonly lastReceivedId = computed(() =>
    this.details()?.members.filter((m) => m.payoutReceivedDate).sort((a, b) => b.payoutOrder - a.payoutOrder)[0]?.id ?? null
  );

  constructor() {
    this.route.queryParamMap.subscribe((q) => {
      const id = Number(q.get('circle'));
      this.selectedId.set(Number.isInteger(id) && id > 0 ? id : null);
    });

    // تحميل القائمة، والتفاصيل عند اختيار جمعية، وإعادة التحميل بعد أي تغيير
    effect(() => {
      this.changed.version();
      const id = this.selectedId();
      untracked(() => {
        this.loadList();
        if (id) this.loadDetails(id);
        else this.details.set(null);
      });
    });
    effect(() => this.document.body.classList.toggle('lock', this.editing() !== null || this.action() !== null));
  }

  // ===== تحميل =====

  protected loadList(): void {
    this.error.set(null);
    this.api.list().subscribe({
      next: (list) => {
        this.circles.set(list);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(apiErrorMessage(err, this.i18n));
      }
    });
  }

  private loadDetails(id: number): void {
    if (this.details()?.id !== id) this.detailsLoading.set(true);
    this.api.get(id).subscribe({
      next: (d) => {
        this.details.set(d);
        this.detailsLoading.set(false);
      },
      error: (err) => {
        this.detailsLoading.set(false);
        this.toast.error(apiErrorMessage(err, this.i18n));
        this.close();
      }
    });
  }

  // ===== تنقل =====

  protected open(c: SavingsCircleSummary): void {
    this.router.navigate([], { relativeTo: this.route, queryParams: { tab: 'circles', circle: c.id } });
  }

  protected close(): void {
    this.router.navigate([], { relativeTo: this.route, queryParams: { tab: 'circles' } });
  }

  // ===== تنسيق =====

  protected month(ymd: string | null): string {
    if (!ymd) return '';
    const [y, m] = ymd.slice(0, 7).split('-').map(Number);
    return monthLabel(this.i18n.lang(), y, m);
  }

  protected date(ymd: string | null): string {
    return ymd ? dateLabel(this.i18n.lang(), ymd) : '';
  }

  protected progressLabel(c: SavingsCircleSummary): string {
    if (c.isCompleted) return this.i18n.t('completed');
    if (c.currentMonthNumber === 0) return this.i18n.t('not_started', { month: this.month(c.startMonth) });
    return this.i18n.t('month_x_of_n', { x: Math.min(c.currentMonthNumber, c.membersCount), n: c.membersCount });
  }

  protected progressPct(c: SavingsCircleSummary): number {
    return c.membersCount ? Math.round((c.receivedCount / c.membersCount) * 100) : 0;
  }

  protected isCurrent(m: CircleMonth): boolean {
    return m.monthNumber === this.details()?.currentMonthNumber;
  }

  protected phoneOf(memberId: number): string | null {
    return this.details()?.members.find((m) => m.id === memberId)?.phoneNumber ?? null;
  }

  // رابط واتساب برسالة جاهزة؛ الأرقام العمانية المحلية (8 أرقام) تُسبق بـ 968
  protected whatsappUrl(memberId: number, month: CircleMonth): string | null {
    const phone = this.phoneOf(memberId);
    const d = this.details();
    if (!phone || !d) return null;
    let digits = phone.replace(/\D/g, '');
    if (digits.startsWith('00')) digits = digits.slice(2);
    if (digits.length === 8) digits = '968' + digits;
    const text = this.i18n.t('whatsapp_msg', {
      amount: `OMR ${d.monthlyAmount.toFixed(3)}`, // المبلغ الحقيقي حتى لو كان إخفاء المبالغ مفعّلًا
      circle: d.name,
      month: this.month(month.month)
    });
    return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
  }

  // ===== إنشاء وتعديل وحذف =====

  protected openNew(): void {
    this.editing.set({ circle: null });
  }

  protected openEdit(): void {
    const d = this.details();
    if (d) this.editing.set({ circle: d });
  }

  protected onSaved(d: SavingsCircleDetails): void {
    const wasNew = this.editing()?.circle === null;
    this.editing.set(null);
    this.details.set(d);
    if (wasNew) this.open(d);
  }

  protected async remove(): Promise<void> {
    const d = this.details();
    if (!d) return;
    const ok = await this.confirm.ask({
      title: this.i18n.t('del_circle_title', { name: d.name }),
      body: this.i18n.t('del_circle_body'),
      confirmText: this.i18n.t('delete')
    });
    if (!ok) return;
    this.api.delete(d.id).subscribe({
      next: () => {
        this.toast.success(this.i18n.t('toast_circle_deleted'));
        this.close();
      },
      error: (err) => this.toast.error(apiErrorMessage(err, this.i18n))
    });
  }

  // ===== الدفعات =====

  protected async onPaymentClick(month: CircleMonth, p: CircleMonth['payments'][number]): Promise<void> {
    const d = this.details();
    if (!d || this.isPaymentLocked(month, p)) return;

    if (p.status === 'Paid' && p.paymentId) {
      const ok = await this.confirm.ask({
        title: this.i18n.t('del_payment_title'),
        body: this.i18n.t('record_payment_body', { name: p.memberName, month: this.month(month.month), amount: this.money.transform(d.monthlyAmount) }),
        confirmText: this.i18n.t('confirm')
      });
      if (!ok) return;
      this.api.deletePayment(d.id, p.paymentId).subscribe({
        next: (res) => {
          this.details.set(res);
          this.toast.success(this.i18n.t('toast_payment_removed'));
        },
        error: (err) => this.toast.error(apiErrorMessage(err, this.i18n))
      });
      return;
    }

    this.openAction({ kind: 'payment', month, memberId: p.memberId, memberName: p.memberName });
  }

  // بعد صرف مبلغ الشهر: الدفعات المسجلة مقفلة، لكن يمكن تسجيل دفعة المتأخر
  protected isPaymentLocked(month: CircleMonth, p: CircleMonth['payments'][number]): boolean {
    return month.payoutReceived && p.status === 'Paid';
  }

  // ===== الاستلام =====

  protected onPayoutClick(member: CircleMember): void {
    const d = this.details();
    if (!d) return;
    const month = d.months.find((m) => m.monthNumber === member.payoutOrder);
    const unpaid = month?.payments.filter((p) => p.status !== 'Paid').map((p) => p.memberName) ?? [];
    this.openAction({ kind: 'payout', member, unpaid });
  }

  protected async undoPayout(member: CircleMember): Promise<void> {
    const d = this.details();
    if (!d) return;
    const ok = await this.confirm.ask({
      title: this.i18n.t('undo_payout_title'),
      body: this.i18n.t('undo_payout_body', { name: member.name }),
      confirmText: this.i18n.t('undo_payout')
    });
    if (!ok) return;
    this.api.undoPayout(d.id, member.id).subscribe({
      next: (res) => {
        this.details.set(res);
        this.toast.success(this.i18n.t('toast_payout_undone'));
      },
      error: (err) => this.toast.error(apiErrorMessage(err, this.i18n))
    });
  }

  // ===== نافذة التاريخ (دفعة أو استلام) =====

  private openAction(a: Action): void {
    this.actionError.set(null);
    this.action.set(a);
  }

  protected actionTitle(a: Action): string {
    return this.i18n.t(a.kind === 'payment' ? 'record_payment_title' : 'record_payout_title');
  }

  protected actionBody(a: Action): string {
    const d = this.details()!;
    if (a.kind === 'payment') {
      return this.i18n.t('record_payment_body', { name: a.memberName, month: this.month(a.month.month), amount: this.money.transform(d.monthlyAmount) });
    }
    return this.i18n.t('record_payout_body', { name: a.member.name, amount: this.money.transform(d.payoutAmount), month: this.month(a.member.payoutMonth) });
  }

  protected actionWarning(a: Action): string | null {
    if (a.kind !== 'payout' || a.unpaid.length === 0) return null;
    return this.i18n.t('warn_unpaid_before', { n: a.unpaid.length, names: a.unpaid.join('، ') });
  }

  protected confirmAction(date: string): void {
    const a = this.action();
    const d = this.details();
    if (!a || !d) return;
    this.actionBusy.set(true);
    this.actionError.set(null);
    const call = a.kind === 'payment'
      ? this.api.recordPayment(d.id, a.memberId, a.month.monthNumber, date)
      : this.api.recordPayout(d.id, a.member.id, date);
    call.subscribe({
      next: (res) => {
        this.actionBusy.set(false);
        this.action.set(null);
        this.details.set(res);
        if (a.kind === 'payout' && a.unpaid.length > 0) {
          this.toast.warning(this.i18n.t('warn_unpaid', { n: a.unpaid.length, names: a.unpaid.join('، ') }));
        } else {
          this.toast.success(this.i18n.t(a.kind === 'payment' ? 'toast_payment' : 'toast_payout'));
        }
      },
      error: (err) => {
        this.actionBusy.set(false);
        this.actionError.set(apiErrorMessage(err, this.i18n));
      }
    });
  }
}
