import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { API_BASE_URL } from './config';
import { Category, Dashboard, SaveCategoryRequest, SaveTransactionRequest, Transaction, TransactionType } from './models';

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
