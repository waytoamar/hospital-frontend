import { Routes } from '@angular/router';
import { roleGuard } from './guards/role-guard';

// Each page is downloaded only when someone opens it, so the receptionist's / pharmacist's
// phone does not download the doctor's screens (and the Excel library) it never uses.
export const routes: Routes = [
  // ---- Public website (no login) ----
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () => import('./components/pages/home/home').then((m) => m.Home),
  },
  {
    path: 'about',
    loadComponent: () => import('./components/pages/about/about').then((m) => m.About),
  },
  {
    // Meta needs this link for WhatsApp Business
    path: 'privacy',
    loadComponent: () => import('./components/pages/privacy/privacy').then((m) => m.Privacy),
  },
  {
    // Public appointment booking (no login); creates a normal visit, pay at the clinic
    path: 'book',
    loadComponent: () => import('./components/pages/book/book').then((m) => m.Book),
  },

  // ---- Sign in ----
  {
    path: 'welcome',
    loadComponent: () => import('./components/pages/welcome/welcome').then((m) => m.Welcome),
  },
  {
    path: 'login',
    loadComponent: () => import('./components/pages/login/login').then((m) => m.LoginComponent),
  },
  {
    path: 'pin/:role',
    loadComponent: () => import('./components/pages/pin-login/pin-login').then((m) => m.PinLogin),
  },
  {
    path: 'forgot-password',
    loadComponent: () => import('./components/pages/forgot-password/forgot-password').then((m) => m.ForgotPassword),
  },
  {
    path: 'reset-password',
    loadComponent: () => import('./components/pages/reset-password/reset-password').then((m) => m.ResetPassword),
  },

  // ---- Staff screens ----
  {
    path: 'dashboard',
    canActivate: [roleGuard('doctor')],
    loadComponent: () => import('./components/pages/dashboard/dashboard').then((m) => m.Dashboard),
  },
  {
    path: 'analytics',
    canActivate: [roleGuard('doctor')],
    loadComponent: () => import('./components/pages/dashboard/analytics/analytics').then((m) => m.Analytics),
  },
  {
    path: 'staff',
    canActivate: [roleGuard('doctor')],
    loadComponent: () => import('./components/pages/staff-manager/staff-manager').then((m) => m.StaffManager),
  },
  {
    path: 'reception',
    canActivate: [roleGuard('receptionist')],
    loadComponent: () => import('./components/pages/reception/reception').then((m) => m.Reception),
  },
  {
    path: 'pharmacy',
    canActivate: [roleGuard('pharmacist')],
    loadComponent: () => import('./components/pages/pharmacy/pharmacy').then((m) => m.Pharmacy),
  },
  {
    path: 'lab',
    canActivate: [roleGuard('lab')],
    loadComponent: () => import('./components/pages/lab/lab').then((m) => m.Lab),
  },

  { path: '**', redirectTo: 'welcome' },
];
