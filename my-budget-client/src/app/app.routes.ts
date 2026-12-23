import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/guards';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () => import('./pages/auth/login.component').then((m) => m.LoginComponent)
  },
  {
    path: 'register',
    canActivate: [guestGuard],
    loadComponent: () => import('./pages/auth/register.component').then((m) => m.RegisterComponent)
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./layout/shell.component').then((m) => m.ShellComponent),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'home' },
      // الصفحات المؤقتة تُستبدل بالصفحات الحقيقية في المراحل 8.2 – 8.6
      { path: 'home', data: { titleKey: 'nav_home' }, loadComponent: () => import('./pages/home/home.component').then((m) => m.HomeComponent) },
      { path: 'categories', data: { titleKey: 'nav_categories' }, loadComponent: () => import('./pages/categories/categories.component').then((m) => m.CategoriesComponent) },
      { path: 'transactions', data: { titleKey: 'nav_transactions' }, loadComponent: () => import('./pages/transactions/transactions.component').then((m) => m.TransactionsComponent) },
      { path: 'goals', data: { titleKey: 'nav_goals' }, loadComponent: () => import('./pages/placeholder/placeholder.component').then((m) => m.PlaceholderComponent) },
      { path: 'profile', data: { titleKey: 'nav_profile' }, loadComponent: () => import('./pages/placeholder/placeholder.component').then((m) => m.PlaceholderComponent) }
    ]
  },
  { path: '**', redirectTo: '' }
];
