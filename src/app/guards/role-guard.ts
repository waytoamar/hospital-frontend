import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { AuthService, Role, homeFor } from '../services/auth';

// Lets only the given role in. Others go to their own screen, or to the start page.
// The server session is checked on EVERY entry: a role remembered in memory
// from before a logout (or an expired cookie) must never re-open a staff
// screen by itself.
export const roleGuard =
  (allowed: Role): CanActivateFn =>
  () => {
    const auth = inject(AuthService);
    const router = inject(Router);

    return auth.me().pipe(
      map(() => {
        const role = auth.getRole();
        if (role === allowed) return true;
        return router.parseUrl(role ? homeFor(role) : '/welcome');
      }),
      catchError(() => {
        auth.clearSession();
        return of(router.parseUrl('/welcome'));
      }),
    );
  };
