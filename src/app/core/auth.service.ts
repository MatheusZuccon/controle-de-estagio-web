import { HttpClient } from '@angular/common/http';
import { Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { tap } from 'rxjs';

export type Session = {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    email: string;
    roles: string[];
    studentId?: string;
    profileCompleted?: boolean;
  };
};

@Injectable({ providedIn: 'root' })
export class AuthService {
  readonly api = 'http://localhost:3000/api/v1';
  session = signal<Session | null>(JSON.parse(localStorage.getItem('session') || 'null'));

  constructor(private http: HttpClient, private router: Router) {}

  login(email: string, password: string) {
    return this.http.post<Session>(`${this.api}/auth/login`, { email, password }).pipe(
      tap(session => {
        localStorage.setItem('session', JSON.stringify(session));
        this.session.set(session);
      }),
    );
  }

  logout(): void {
    localStorage.removeItem('session');
    this.session.set(null);
    void this.router.navigateByUrl('/login');
  }

  setProfileCompleted(profileCompleted: boolean): void {
    const current = this.session();
    if (!current) return;

    const session = { ...current, user: { ...current.user, profileCompleted } };
    localStorage.setItem('session', JSON.stringify(session));
    this.session.set(session);
  }

  get isCoordinator(): boolean {
    return this.session()?.user.roles.includes('COORDINATOR') ?? false;
  }

  get isStudent(): boolean {
    return this.session()?.user.roles.includes('STUDENT') ?? false;
  }

  get profileCompleted(): boolean {
    return this.session()?.user.profileCompleted ?? false;
  }
}
