import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { AppHeaderComponent } from '../../shared/app-header.component';

@Component({
  standalone: true,
  imports: [CommonModule, AppHeaderComponent],
  styleUrl: './home.component.scss',
  template: `
    <main class="home-page">
      <app-header></app-header>

      <section class="page-heading">
        <div class="welcome">
          <h1>{{ greeting }}<ng-container *ngIf="name()">, {{ name() }}</ng-container>!</h1>
          <time class="clock" [attr.datetime]="now().toISOString()"><span>{{ dateLabel }}</span><span aria-hidden="true"> | </span><span>{{ timeLabel }}</span></time>
        </div>
      </section>

      <nav class="menu-options" aria-label="Controles dispon&#237;veis">

        <button *ngIf="auth.isStudent" type="button" class="menu-item menu-student" (click)="router.navigateByUrl('/student-profile')">
          <span class="menu-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m2.5 8.5 9.5-5 9.5 5-9.5 5-9.5-5Z"/><path d="M6 10.4v4.4c3.7 2.8 8.3 2.8 12 0v-4.4M21.5 8.5v6"/></svg></span>
          <span class="menu-content"><strong>Controle de Estagi&#225;rio</strong><small>Cadastre e mantenha seus dados acad&#234;micos e pessoais.</small></span>
          <span class="menu-arrow" aria-hidden="true">&#8594;</span>
        </button>
        <button *ngIf="auth.isCoordinator || auth.profileCompleted" type="button" class="menu-item menu-tce" (click)="router.navigateByUrl('/tces')">
          <span class="menu-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M6 2.5h8l4 4v15H6z"/><path d="M14 2.5v4h4M9 11h6M9 14h6M9 17h4"/></svg></span>
          <span class="menu-content"><strong>Controle TCE</strong><small>Cadastre, acompanhe e gerencie os Termos de Compromisso de Est&#225;gio.</small></span>
          <span class="menu-arrow" aria-hidden="true">&#8594;</span>
        </button>

        <button *ngIf="auth.isCoordinator || auth.profileCompleted" type="button" class="menu-item menu-report" (click)="router.navigateByUrl('/internship-reports')">
          <span class="menu-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M9 4H5v17h14V4h-4M9 2h6v4H9z"/><path d="M9 17v-3m3 3v-6m3 6v-4"/></svg></span>
          <span class="menu-content"><strong>Controle Relat&#243;rio de est&#225;gio</strong><small>Cadastre, gere e acompanhe seus relat&#243;rios de atividades.</small></span>
          <span class="menu-arrow" aria-hidden="true">&#8594;</span>
        </button>
      </nav>
    </main>
  `
})
export class HomeComponent implements OnInit, OnDestroy {
  name = signal('');
  gender = signal('');
  now = signal(new Date());
  private timer?: ReturnType<typeof setInterval>;
  private readonly dateFormatter = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  private readonly timeFormatter = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit', second: '2-digit' });
  constructor(public auth: AuthService, public router: Router, private http: HttpClient) {}
  get dateLabel(): string { return this.dateFormatter.format(this.now()); }
  get timeLabel(): string { return this.timeFormatter.format(this.now()); }
  get greeting(): string {
    const gender = this.gender().trim().toLocaleLowerCase('pt-BR');
    if (gender === 'masculino' || gender === 'trans (masculino)') return 'Bem-vindo';
    if (gender === 'feminino' || gender === 'trans (feminino)') return 'Bem-vinda';
    return 'Olá';
  }
  ngOnInit(): void {
    this.timer = setInterval(() => { this.now.set(new Date()); }, 1000);
    if (this.auth.isStudent) {
      this.http.get<{ name?: string; socialName?: string; gender?: string }>(`${this.auth.api}/students/me`).subscribe({ next: user => { this.name.set(user.socialName || user.name || ''); this.gender.set(user.gender || ''); }, error: () => {} });
    } else {
      this.http.get<{ name?: string }>(`${this.auth.api}/auth/me`).subscribe({ next: user => { this.name.set(user.name || ''); }, error: () => {} });
    }
  }
  ngOnDestroy(): void { if (this.timer) clearInterval(this.timer); }
}
