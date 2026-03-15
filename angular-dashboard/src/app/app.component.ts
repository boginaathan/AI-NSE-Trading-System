import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet],
  template: `
    <nav class="navbar">
      <div class="nav-brand">
        <span class="nav-icon">📈</span>
        <span class="nav-title">AI NSE Trading System</span>
        <span class="nav-badge">Chronos-2 Powered</span>
      </div>
      <div class="nav-links">
        <a routerLink="/dashboard">Dashboard</a>
        <a routerLink="/portfolio">Portfolio</a>
        <a routerLink="/signals">Signals</a>
      </div>
    </nav>
    <main class="main-content">
      <router-outlet />
    </main>
  `,
  styles: [`
    .navbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
      padding: 0 2rem;
      height: 64px;
      border-bottom: 1px solid #334155;
      position: sticky;
      top: 0;
      z-index: 100;
    }
    .nav-brand { display: flex; align-items: center; gap: 0.75rem; }
    .nav-icon { font-size: 1.5rem; }
    .nav-title { color: #f1f5f9; font-size: 1.25rem; font-weight: 700; letter-spacing: -0.02em; }
    .nav-badge {
      background: linear-gradient(135deg, #3b82f6, #8b5cf6);
      color: white; font-size: 0.65rem; padding: 2px 8px;
      border-radius: 999px; font-weight: 600; letter-spacing: 0.05em;
    }
    .nav-links { display: flex; gap: 2rem; }
    .nav-links a { color: #94a3b8; text-decoration: none; font-weight: 500; transition: color 0.2s; }
    .nav-links a:hover, .nav-links a.active { color: #3b82f6; }
    .main-content { min-height: calc(100vh - 64px); background: #0f172a; }
  `]
})
export class AppComponent {}
