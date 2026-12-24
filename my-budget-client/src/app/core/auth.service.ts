import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, map, switchMap, tap } from 'rxjs';
import { API_BASE_URL } from './config';
import { LoginRequest, Profile, RegisterRequest } from './models';

const TOKEN_KEY = 'mybudget.token';

// يقرأ تاريخ انتهاء التوكن من داخله (JWT) ويتجاهل التوكن المنتهي
function readValidToken(): string | null {
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return null;
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    if (typeof payload.exp === 'number' && payload.exp * 1000 <= Date.now()) {
      localStorage.removeItem(TOKEN_KEY);
      return null;
    }
    return token;
  } catch {
    return null;
  }
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);

  private readonly _token = signal<string | null>(readValidToken());
  readonly token = this._token.asReadonly();
  readonly isLoggedIn = computed(() => this._token() !== null);

  // بيانات المستخدم الحالي (الاسم يُستخدم في الأحرف الأولى والتحية)
  readonly profile = signal<Profile | null>(null);

  login(request: LoginRequest): Observable<void> {
    return this.http.post<{ token: string }>(`${API_BASE_URL}/Auth/login`, request).pipe(
      tap((res) => this.setToken(res.token)),
      switchMap(() => this.loadProfile()),
      map(() => undefined)
    );
  }

  // إنشاء الحساب ثم تسجيل الدخول مباشرة
  register(request: RegisterRequest): Observable<void> {
    return this.http
      .post(`${API_BASE_URL}/Auth/register`, request, { responseType: 'text' })
      .pipe(switchMap(() => this.login({ email: request.email, password: request.password })));
  }

  updateProfile(request: Omit<Profile, 'email'>): Observable<Profile> {
    return this.http.put<Profile>(`${API_BASE_URL}/Profile`, request).pipe(tap((p) => this.profile.set(p)));
  }

  loadProfile(): Observable<Profile> {
    return this.http.get<Profile>(`${API_BASE_URL}/Profile`).pipe(tap((p) => this.profile.set(p)));
  }

  logout(): void {
    try {
      localStorage.removeItem(TOKEN_KEY);
    } catch {}
    this._token.set(null);
    this.profile.set(null);
  }

  private setToken(token: string): void {
    try {
      localStorage.setItem(TOKEN_KEY, token);
    } catch {}
    this._token.set(token);
  }
}
