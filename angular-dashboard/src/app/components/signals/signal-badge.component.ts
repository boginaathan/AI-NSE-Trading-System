import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TradingSignal } from '../../services/trading-api.service';

@Component({
  selector: 'app-signal-badge',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="signal-card" [ngClass]="signal.action.toLowerCase()">
      <div class="signal-icon">{{ icon }}</div>
      <div class="signal-info">
        <div class="signal-action">{{ signal.action }}</div>
        <div class="signal-strength">{{ signal.strength }} · {{ signal.confidence }}% confidence</div>
        <div class="signal-return" [class.pos]="signal.predicted_return_30d_pct > 0"
             [class.neg]="signal.predicted_return_30d_pct < 0">
          Expected 30d: {{ signal.predicted_return_30d_pct > 0 ? '+' : '' }}{{ signal.predicted_return_30d_pct | number:'1.1-1' }}%
        </div>
      </div>
    </div>
  `,
  styles: [`
    .signal-card {
      display: flex; align-items: center; gap: 1rem;
      padding: 1.25rem 1.75rem; border-radius: 16px;
      border: 2px solid; min-width: 220px;
    }
    .signal-card.buy   { background: rgba(74,222,128,0.08); border-color: #4ade80; }
    .signal-card.sell  { background: rgba(248,113,113,0.08); border-color: #f87171; }
    .signal-card.hold  { background: rgba(251,191,36,0.08);  border-color: #fbbf24; }
    .signal-icon { font-size: 2.5rem; }
    .signal-action { font-size: 1.75rem; font-weight: 800; letter-spacing: -0.02em; }
    .buy .signal-action   { color: #4ade80; }
    .sell .signal-action  { color: #f87171; }
    .hold .signal-action  { color: #fbbf24; }
    .signal-strength { font-size: 0.8rem; color: #64748b; margin-top: 0.1rem; }
    .signal-return { font-size: 0.875rem; font-weight: 600; margin-top: 0.3rem; }
    .signal-return.pos { color: #4ade80; }
    .signal-return.neg { color: #f87171; }
  `]
})
export class SignalBadgeComponent {
  @Input() signal!: TradingSignal;
  @Input() symbol = '';

  get icon(): string {
    return this.signal.action === 'BUY' ? '🟢' : this.signal.action === 'SELL' ? '🔴' : '🟡';
  }
}
