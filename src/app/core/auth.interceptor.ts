import { inject } from '@angular/core';
import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { catchError, throwError } from 'rxjs';
import { AuthService } from './auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const session = auth.session();
  const accessToken = session?.accessToken;
  const isLoginRequest = req.url.endsWith('/auth/login');
  const authenticatedRequest = accessToken && !isLoginRequest
    ? req.clone({ setHeaders: { Authorization: `Bearer ${accessToken}` } })
    : req;

  return next(authenticatedRequest).pipe(
    catchError((error: unknown) => {
      if (
        error instanceof HttpErrorResponse &&
        error.status === 401 &&
        accessToken &&
        !isLoginRequest &&
        auth.session()?.accessToken === accessToken
      ) {
        auth.logout();
      }

      return throwError(() => error);
    }),
  );
};
