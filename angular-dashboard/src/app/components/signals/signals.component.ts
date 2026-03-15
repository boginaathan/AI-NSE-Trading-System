import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TradingApiService, StockPrediction } from '../../services/trading-api.service';

@Component({
  selector: 'app-signals',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="signals-page">
      <div class="page-header">
        <h1>AI Trading Signals</h1>
        <p>Real-time BUY / SELL / HOLD signals for all NSE stocks</p>
        <button class="btn-refresh" (click)="loadAll()" [disabled]="loading">
          {{ loading ? '⟳ Refreshing…' : '⟳ Refresh All' }}
        </button>
      </div>

      <div *ngIf="loading" class="loading-state">
        <div class="spinner"></div>
        <p>Running Chronos-2 predictions for all stocks…</p>
      </div>

      <div *ngIf="!loading" class="signals-grid">
        <div class="signal-card" *ngFor="let pred of predictions"
             [ngClass]="pred.signal.action.toLowerCase()">
          <div class="card-top">
            <span class="symbol">{{ pred.symbol }}</span>
            <span class="action-badge" [ngClass]="pred.signal.action.toLowerCase()">
              {{ pred.signal.action }}
            </span>
          </div>
          <div class="price-row">
            <span class="current">₹{{ pred.current_price | number:'1.2-2' }}</span>
            <span class="arrow">→</span>
            <span class="predicted">₹{{ lastPrice(pred) | number:'1.2-2' }}</span>
          </div>
          <div class="return-row" [class.pos]="pred.signal.predicted_return_30d_pct > 0"
               [class.neg]="pred.signal.predicted_return_30d_pct < 0">
            {{ pred.signal.predicted_return_30d_pct > 0 ? '+' : '' }}
            {{ pred.signal.predicted_return_30d_pct | number:'1.1-1' }}% (30d)
          </div>
          <div class="indicators">
            <span class="ind">RSI: {{ pred.signal.rsi | number:'1.0-0' }}</span>
            <span class="ind">Confidence: {{ pred.signal.confidence }}%</span>
            <span class="ind" [class.strong]="pred.signal.strength === 'Strong'">
              {{ pred.signal.strength }}
            </span>
          </div>
          <div class="reasons">
            <div class="reason" *ngFor="let r of pred.signal.reasons.slice(0,2)">• {{ r }}</div>
          </div>
        </div>
      </div>

      <div *ngIf="errors.length > 0" class="errors">
        <div *ngFor="let e of errors" class="error-item">⚠ {{ e.symbol }}: {{ e.error }}</div>
      </div>
    </div>
  `,
  styles: [`
    .signals-page { padding: 2rem; color: #f1f5f9; max-width: 1400px; margin: 0 auto; }
    .page-header { display: flex; align-items: center; gap: 1.5rem; margin-bottom: 2rem; flex-wrap: wrap; }
    .page-header h1 { font-size: 2rem; font-weight: 700; margin: 0; }
    .page-header p { color: #64748b; margin: 0; flex: 1; }
    .btn-refresh {
      background: #1e293b; border: 1px solid #334155; color: #94a3b8;
      padding: 0.5rem 1.25rem; border-radius: 8px; cursor: pointer; font-weight: 600;
    }
    .btn-refresh:hover { border-color: #3b82f6; color: #3b82f6; }
    .loading-state { text-align: center; padding: 4rem; color: #64748b; }
    .spinner {
      width: 48px; height: 48px; border: 3px solid #334155;
      border-top-color: #3b82f6; border-radius: 50%;
      animation: spin 0.8s linear infinite; margin: 0 auto 1rem;
    }
    @keyframes spin { to { transform: rotate(360deg); } }
    .signals-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 1rem; }
    .signal-card {
      background: #1e293b; border: 1px solid #334155; border-radius: 16px;
      padding: 1.25rem; transition: border-color 0.2s, transform 0.15s;
    }
    .signal-card:hover { transform: translateY(-2px); }
    .signal-card.buy  { border-color: rgba(74,222,128,0.4); }
    .signal-card.sell { border-color: rgba(248,113,113,0.4); }
    .signal-card.hold { border-color: rgba(251,191,36,0.4); }
    .card-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.75rem; }
    .symbol { font-size: 1.1rem; font-weight: 700; color: #f8fafc; }
    .action-badge { font-size: 0.75rem; font-weight: 700; padding: 3px 10px; border-radius: 999px; }
    .action-badge.buy  { background: rgba(74,222,128,0.15); color: #4ade80; }
    .action-badge.sell { background: rgba(248,113,113,0.15); color: #f87171; }
    .action-badge.hold { background: rgba(251,191,36,0.15);  color: #fbbf24; }
    .price-row { display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.4rem; font-size: 0.9rem; color: #94a3b8; }
    .current { color: #f1f5f9; font-weight: 600; }
    .predicted { color: #3b82f6; font-weight: 600; }
    .return-row { font-size: 0.875rem; font-weight: 700; margin-bottom: 0.75rem; }
    .pos { color: #4ade80; }
    .neg { color: #f87171; }
    .indicators { display: flex; gap: 0.5rem; flex-wrap: wrap; margin-bottom: 0.5rem; }
    .ind { font-size: 0.7rem; background: #0f172a; border: 1px solid #334155; color: #64748b; padding: 2px 6px; border-radius: 4px; }
    .ind.strong { border-color: #3b82f6; color: #3b82f6; }
    .reasons { }
    .reason { font-size: 0.75rem; color: #475569; }
    .errors { margin-top: 1.5rem; }
    .error-item { background: #451a18; border: 1px solid #7f1d1d; border-radius: 8px; padding: 0.5rem 1rem; color: #fca5a5; margin-bottom: 0.5rem; }
  `]
})
export class SignalsComponent implements OnInit {
  predictions: StockPrediction[] = [];
  errors: any[] = [];
  loading = false;

  readonly stocks = ['RELIANCE','TCS','INFY','HDFCBANK','ICICIBANK','HINDUNILVR','SBIN','BAJFINANCE','WIPRO','ADANIENT'];

  constructor(private api: TradingApiService) {}
  ngOnInit() { this.loadAll(); }

  loadAll() {
    this.loading = true;
    this.predictions = [];
    this.errors = [];
    this.api.predictBatch(this.stocks).subscribe({
      next: (data) => {
        this.predictions = data.predictions;
        this.errors = data.errors;
        this.loading = false;
      },
      error: () => { this.loading = false; },
    });
  }

  lastPrice(pred: StockPrediction): number {
    return pred.predictions.at(-1)?.predicted_price ?? 0;
  }
}
