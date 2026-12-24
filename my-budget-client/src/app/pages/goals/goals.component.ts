import { Component, DOCUMENT, computed, effect, inject, signal, untracked } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { forkJoin } from 'rxjs';
import { DataChangedService, SavingsGoalApi } from '../../core/api.services';
import { SavingsGoal, SuggestedGoal } from '../../core/models';
import { apiErrorMessage } from '../../shared/api-error';
import { ConfirmService } from '../../shared/confirm.service';
import { dateLabel, goalName } from '../../shared/format';
import { I18nService } from '../../shared/i18n.service';
import { IconComponent } from '../../shared/icon.component';
import { MoneyPipe } from '../../shared/money.pipe';
import { TPipe } from '../../shared/t.pipe';
import { ToastService } from '../../shared/toast.service';
import { ContributionDialogComponent } from './contribution-dialog.component';
import { GoalDialogComponent } from './goal-dialog.component';
import { HistoryDialogComponent } from './history-dialog.component';
import { CirclesComponent } from './circles/circles.component';

type Dialog =
  | { kind: 'goal'; goal: SavingsGoal | null; suggestion: SuggestedGoal | null }
  | { kind: 'contribution'; goal: SavingsGoal; mode: 'Deposit' | 'Withdraw' }
  | { kind: 'history'; goal: SavingsGoal };

@Component({
  selector: 'app-goals',
  imports: [IconComponent, TPipe, MoneyPipe, GoalDialogComponent, ContributionDialogComponent, HistoryDialogComponent, CirclesComponent],
  providers: [MoneyPipe],
  templateUrl: './goals.component.html'
})
export class GoalsComponent {
  private readonly api = inject(SavingsGoalApi);
  private readonly changed = inject(DataChangedService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);
  private readonly money = inject(MoneyPipe);
  private readonly document = inject(DOCUMENT);
  protected readonly i18n = inject(I18nService);

  protected readonly goals = signal<SavingsGoal[]>([]);
  protected readonly suggestions = signal<SuggestedGoal[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly dialog = signal<Dialog | null>(null);

  // التبويب الحالي يُحفظ في الرابط: /goals?tab=circles
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  protected readonly tab = signal<'goals' | 'circles'>('goals');

  protected readonly totals = computed(() => {
    const list = this.goals();
    return {
      saved: list.reduce((s, g) => s + g.savedAmount, 0),
      target: list.reduce((s, g) => s + g.targetAmount, 0),
      left: list.reduce((s, g) => s + g.remainingAmount, 0)
    };
  });

  constructor() {
    this.route.queryParamMap.subscribe((q) => this.tab.set(q.get('tab') === 'circles' ? 'circles' : 'goals'));
    effect(() => {
      this.changed.version();
      untracked(() => this.load());
    });
    effect(() => this.document.body.classList.toggle('lock', this.dialog() !== null));
  }

  protected name(g: { name: string; defaultKey: string | null }): string {
    return goalName(this.i18n, g.name, g.defaultKey);
  }

  protected targetDate(g: SavingsGoal): string | null {
    return g.targetDate ? this.i18n.t('goal_by', { date: dateLabel(this.i18n.lang(), g.targetDate) }) : null;
  }

  protected setTab(tab: 'goals' | 'circles'): void {
    this.router.navigate([], { relativeTo: this.route, queryParams: tab === 'circles' ? { tab } : {} });
  }

  protected openNew(): void {
    this.dialog.set({ kind: 'goal', goal: null, suggestion: null });
  }

  protected openSuggestion(s: SuggestedGoal): void {
    this.dialog.set({ kind: 'goal', goal: null, suggestion: s });
  }

  protected openEdit(g: SavingsGoal): void {
    this.dialog.set({ kind: 'goal', goal: g, suggestion: null });
  }

  protected openContribution(g: SavingsGoal, mode: 'Deposit' | 'Withdraw'): void {
    this.dialog.set({ kind: 'contribution', goal: g, mode });
  }

  protected openHistory(g: SavingsGoal): void {
    this.dialog.set({ kind: 'history', goal: g });
  }

  protected async remove(g: SavingsGoal): Promise<void> {
    const ok = await this.confirm.ask({
      title: this.i18n.t('del_goal_title', { name: this.name(g) }),
      body: this.i18n.t('del_goal_body', { amount: this.money.transform(g.savedAmount) }),
      confirmText: this.i18n.t('delete')
    });
    if (!ok) return;
    this.api.delete(g.id).subscribe({
      next: () => this.toast.success(this.i18n.t('toast_goal_deleted')),
      error: (err) => this.toast.error(apiErrorMessage(err, this.i18n))
    });
  }

  protected load(): void {
    this.error.set(null);
    forkJoin({ goals: this.api.list(), suggestions: this.api.suggestions() }).subscribe({
      next: ({ goals, suggestions }) => {
        this.goals.set(goals);
        this.suggestions.set(suggestions);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(apiErrorMessage(err, this.i18n));
      }
    });
  }
}
