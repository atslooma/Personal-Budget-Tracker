import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { API_BASE_URL } from './config';
import {
  Category, ContributionRequest, Dashboard, SaveCategoryRequest, SaveGoalRequest, SaveTransactionRequest,
  SaveCircleRequest, SavingsCircleDetails, SavingsCircleSummary,
  SavingsGoal, SavingsGoalDetails, SuggestedGoal, Transaction, TransactionType
} from './models';

// يزيد بعد كل إضافة/تعديل/حذف، فتعيد الصفحات المفتوحة تحميل بياناتها (تحديث الرصيد مباشرة)
@Injectable({ providedIn: 'root' })
export class DataChangedService {
  readonly version = signal(0);
  notify(): void {
    this.version.update((v) => v + 1);
  }
}

@Injectable({ providedIn: 'root' })
export class DashboardApi {
  private readonly http = inject(HttpClient);

  get(year: number, month: number): Observable<Dashboard> {
    const params = new HttpParams().set('year', year).set('month', month);
    return this.http.get<Dashboard>(`${API_BASE_URL}/Dashboard`, { params });
  }
}

@Injectable({ providedIn: 'root' })
export class CategoryApi {
  private readonly http = inject(HttpClient);

  private readonly changed = inject(DataChangedService);

  list(type?: TransactionType): Observable<Category[]> {
    const params = type ? new HttpParams().set('type', type) : undefined;
    return this.http.get<Category[]>(`${API_BASE_URL}/Category`, { params });
  }

  create(request: SaveCategoryRequest): Observable<Category> {
    return this.http.post<Category>(`${API_BASE_URL}/Category`, request).pipe(tap(() => this.changed.notify()));
  }

  update(id: number, request: SaveCategoryRequest): Observable<Category> {
    return this.http.put<Category>(`${API_BASE_URL}/Category/${id}`, request).pipe(tap(() => this.changed.notify()));
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${API_BASE_URL}/Category/${id}`).pipe(tap(() => this.changed.notify()));
  }
}

@Injectable({ providedIn: 'root' })
export class TransactionApi {
  private readonly http = inject(HttpClient);
  private readonly changed = inject(DataChangedService);

  list(): Observable<Transaction[]> {
    return this.http.get<Transaction[]>(`${API_BASE_URL}/Transaction`);
  }

  get(id: number): Observable<Transaction> {
    return this.http.get<Transaction>(`${API_BASE_URL}/Transaction/${id}`);
  }

  create(request: SaveTransactionRequest): Observable<Transaction> {
    return this.http.post<Transaction>(`${API_BASE_URL}/Transaction`, request).pipe(tap(() => this.changed.notify()));
  }

  update(id: number, request: SaveTransactionRequest): Observable<Transaction> {
    return this.http.put<Transaction>(`${API_BASE_URL}/Transaction/${id}`, request).pipe(tap(() => this.changed.notify()));
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${API_BASE_URL}/Transaction/${id}`).pipe(tap(() => this.changed.notify()));
  }
}

@Injectable({ providedIn: 'root' })
export class SavingsGoalApi {
  private readonly http = inject(HttpClient);
  private readonly changed = inject(DataChangedService);
  private readonly base = `${API_BASE_URL}/SavingsGoal`;

  list(): Observable<SavingsGoal[]> {
    return this.http.get<SavingsGoal[]>(this.base);
  }

  suggestions(): Observable<SuggestedGoal[]> {
    return this.http.get<SuggestedGoal[]>(`${this.base}/suggestions`);
  }

  get(id: number): Observable<SavingsGoalDetails> {
    return this.http.get<SavingsGoalDetails>(`${this.base}/${id}`);
  }

  create(request: SaveGoalRequest): Observable<SavingsGoalDetails> {
    return this.http.post<SavingsGoalDetails>(this.base, request).pipe(tap(() => this.changed.notify()));
  }

  update(id: number, request: SaveGoalRequest): Observable<SavingsGoalDetails> {
    return this.http.put<SavingsGoalDetails>(`${this.base}/${id}`, request).pipe(tap(() => this.changed.notify()));
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`).pipe(tap(() => this.changed.notify()));
  }

  addContribution(id: number, request: ContributionRequest): Observable<SavingsGoalDetails> {
    return this.http
      .post<SavingsGoalDetails>(`${this.base}/${id}/contributions`, request)
      .pipe(tap(() => this.changed.notify()));
  }

  deleteContribution(id: number, contributionId: number): Observable<SavingsGoalDetails> {
    return this.http
      .delete<SavingsGoalDetails>(`${this.base}/${id}/contributions/${contributionId}`)
      .pipe(tap(() => this.changed.notify()));
  }
}

@Injectable({ providedIn: 'root' })
export class SavingsCircleApi {
  private readonly http = inject(HttpClient);
  private readonly changed = inject(DataChangedService);
  private readonly base = `${API_BASE_URL}/SavingsCircle`;

  list(): Observable<SavingsCircleSummary[]> {
    return this.http.get<SavingsCircleSummary[]>(this.base);
  }

  get(id: number): Observable<SavingsCircleDetails> {
    return this.http.get<SavingsCircleDetails>(`${this.base}/${id}`);
  }

  create(request: SaveCircleRequest): Observable<SavingsCircleDetails> {
    return this.notify(this.http.post<SavingsCircleDetails>(this.base, request));
  }

  update(id: number, request: SaveCircleRequest): Observable<SavingsCircleDetails> {
    return this.notify(this.http.put<SavingsCircleDetails>(`${this.base}/${id}`, request));
  }

  delete(id: number): Observable<void> {
    return this.notify(this.http.delete<void>(`${this.base}/${id}`));
  }

  recordPayment(id: number, memberId: number, monthNumber: number, paidDate: string): Observable<SavingsCircleDetails> {
    return this.notify(this.http.post<SavingsCircleDetails>(`${this.base}/${id}/payments`, { memberId, monthNumber, paidDate }));
  }

  deletePayment(id: number, paymentId: number): Observable<SavingsCircleDetails> {
    return this.notify(this.http.delete<SavingsCircleDetails>(`${this.base}/${id}/payments/${paymentId}`));
  }

  recordPayout(id: number, memberId: number, receivedDate: string): Observable<SavingsCircleDetails> {
    return this.notify(this.http.post<SavingsCircleDetails>(`${this.base}/${id}/members/${memberId}/payout`, { receivedDate }));
  }

  undoPayout(id: number, memberId: number): Observable<SavingsCircleDetails> {
    return this.notify(this.http.delete<SavingsCircleDetails>(`${this.base}/${id}/members/${memberId}/payout`));
  }

  // رصيد الجمعيات يؤثر على الرصيد في الرئيسية، فنبلّغ الصفحات بعد كل تغيير
  private notify<T>(call: Observable<T>): Observable<T> {
    return call.pipe(tap(() => this.changed.notify()));
  }
}
