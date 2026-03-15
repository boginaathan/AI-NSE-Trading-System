import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TradingApiService, StockPrediction } from '../../services/trading-api.service';
import { StockChartComponent } from '../stock-chart/stock-chart.component';
import { SignalBadgeComponent } from '../signals/signal-badge.component';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, StockChartComponent, SignalBadgeComponent],
  template: `
    <div class="dashboard">
      <div class="page-header">
        <h1>AI Market Dashboard</h1>
        <p>30-day predictions powered by Chronos-2 · NSE Stocks</p>
      </div>

      <!-- Stock Selector -->
      <div class="controls">
        <div class="stock-grid">
          <button
            *ngFor="let s of stocks"
            class="stock-btn"
            [class.active]="selectedSymbol === s"
            (click)="selectStock(s)">
            {{ s }}
          </button>
        </div>
        <div class="days-control">
          <label>Horizon:</label>
          <select [(ngModel)]="selectedDays" (change)="loadPrediction()">
            <option value="7">7 days</option>
            <option value="14">14 days</option>
            <option value="30" selected>30 days</option>
            <option value="60">60 days</option>
          </select>
        </div>
      </div>

      <!-- Loading State -->
      <div *ngIf="loading" class="loading-state">
        <div class="spinner"></div>
        <p>Running Chronos-2 prediction for {{ selectedSymbol }}…</p>
      </div>

      <!-- Error State -->
      <div *ngIf="error && !loading" class="error-state">
        <span>⚠️</span> {{ error }}
      </div>

      <!-- Prediction Results -->
      <div *ngIf="prediction && !loading" class="prediction-results">
        <!-- Price Cards -->
        <div class="metric-cards">
          <div class="metric-card">
            <div class="metric-label">Current Price</div>
            <div class="metric-value">₹{{ prediction.current_price | number:'1.2-2' }}</div>
          </div>
          <div class="metric-card highlight">
            <div class="metric-label">Predicted ({{ selectedDays }}d)</div>
            <div class="metric-value">₹{{ lastPrediction | number:'1.2-2' }}</div>
            <div class="metric-change" [class.positive]="predReturn > 0" [class.negative]="predReturn < 0">
              {{ predReturn > 0 ? '+' : '' }}{{ predReturn | number:'1.2-2' }}%
            </div>
          </div>
          <div class="metric-card">
            <div class="metric-label">RSI (14)</div>
            <div class="metric-value">{{ prediction.signal.rsi | number:'1.1-1' }}</div>
            <div class="metric-sub" [class.oversold]="prediction.signal.rsi < 35" [class.overbought]="prediction.signal.rsi > 65">
              {{ prediction.signal.rsi < 35 ? 'Oversold' : prediction.signal.rsi > 65 ? 'Overbought' : 'Neutral' }}
            </div>
          </div>
          <div class="metric-card">
            <div class="metric-label">AI Confidence</div>
            <div class="metric-value">{{ prediction.signal.confidence }}%</div>
            <div class="confidence-bar">
              <div class="confidence-fill" [style.width]="prediction.signal.confidence + '%'"></div>
            </div>
          </div>
        </div>

        <!-- Signal -->
        <div class="signal-section">
          <app-signal-badge [signal]="prediction.signal" [symbol]="prediction.symbol"></app-signal-badge>
          <div class="reasons">
            <div class="reason" *ngFor="let r of prediction.signal.reasons">
              <span class="reason-dot">•</span> {{ r }}
            </div>
          </div>
        </div>

        <!-- Chart -->
        <app-stock-chart [prediction]="prediction" [symbol]="selectedSymbol"></app-stock-chart>

        <div class="data-note" *ngIf="prediction.cached">
          ⚡ Served from cache · <span>Generated: {{ prediction.generated_at | date:'medium' }}</span>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .dashboard { padding: 2rem; color: #f1f5f9; max-width: 1400px; margin: 0 auto; }
    .page-header { margin-bottom: 2rem; }
    .page-header h1 { font-size: 2rem; font-weight: 700; margin: 0; color: #f8fafc; }
    .page-header p { color: #64748b; margin: 0.5rem 0 0; }
    .controls { display: flex; align-items: center; gap: 1.5rem; margin-bottom: 2rem; flex-wrap: wrap; }
    .stock-grid { display: flex; gap: 0.5rem; flex-wrap: wrap; }
    .stock-btn {
      padding: 0.4rem 1rem; border: 1px solid #334155; border-radius: 8px;
      background: #1e293b; color: #94a3b8; cursor: pointer; font-size: 0.875rem;
      font-weight: 600; transition: all 0.2s;
    }
    .stock-btn:hover { border-color: #3b82f6; color: #3b82f6; }
    .stock-btn.active { background: #3b82f6; border-color: #3b82f6; color: white; }
    .days-control { display: flex; align-items: center; gap: 0.5rem; color: #94a3b8; }
    .days-control select {
      background: #1e293b; border: 1px solid #334155; color: #f1f5f9;
      padding: 0.4rem 0.75rem; border-radius: 8px; cursor: pointer;
    }
    .loading-state { text-align: center; padding: 3rem; color: #64748b; }
    .spinner {
      width: 40px; height: 40px; border: 3px solid #334155;
      border-top-color: #3b82f6; border-radius: 50%;
      animation: spin 0.8s linear infinite; margin: 0 auto 1rem;
    }
    @keyframes spin { to { transform: rotate(360deg); } }
    .error-state { background: #451a18; border: 1px solid #7f1d1d; border-radius: 12px; padding: 1rem 1.5rem; color: #fca5a5; }
    .metric-cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem; margin-bottom: 1.5rem; }
    .metric-card {
      background: #1e293b; border: 1px solid #334155; border-radius: 12px;
      padding: 1.25rem; transition: border-color 0.2s;
    }
    .metric-card.highlight { border-color: #3b82f6; background: rgba(59,130,246,0.08); }
    .metric-label { font-size: 0.75rem; color: #64748b; text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 0.5rem; }
    .metric-value { font-size: 1.75rem; font-weight: 700; color: #f8fafc; }
    .metric-change { font-size: 0.875rem; font-weight: 600; margin-top: 0.25rem; }
    .metric-change.positive { color: #4ade80; }
    .metric-change.negative { color: #f87171; }
    .metric-sub { font-size: 0.75rem; margin-top: 0.25rem; }
    .metric-sub.oversold { color: #4ade80; }
    .metric-sub.overbought { color: #f87171; }
    .confidence-bar { height: 4px; background: #334155; border-radius: 2px; margin-top: 0.75rem; }
    .confidence-fill { height: 100%; background: linear-gradient(90deg, #3b82f6, #8b5cf6); border-radius: 2px; transition: width 0.5s; }
    .signal-section { display: flex; gap: 2rem; align-items: flex-start; margin-bottom: 1.5rem; flex-wrap: wrap; }
    .reasons { display: flex; flex-direction: column; gap: 0.4rem; }
    .reason { color: #94a3b8; font-size: 0.875rem; }
    .reason-dot { color: #3b82f6; margin-right: 0.25rem; }
    .data-note { font-size: 0.75rem; color: #475569; margin-top: 1rem; }
  `]
})
export class DashboardComponent implements OnInit {
  stocks = ['RELIANCE','TCS','INFY','HDFCBANK','ICICIBANK','HINDUNILVR','SBIN','BAJFINANCE','WIPRO','ADANIENT'];
  selectedSymbol = 'RELIANCE';
  selectedDays = 30;
  prediction: StockPrediction | null = null;
  loading = false;
  error = '';

  get lastPrediction(): number {
    return this.prediction?.predictions.at(-1)?.predicted_price ?? 0;
  }

  get predReturn(): number {
    if (!this.prediction) return 0;
    return ((this.lastPrediction - this.prediction.current_price) / this.prediction.current_price) * 100;
  }

  constructor(private api: TradingApiService) {}

  ngOnInit() { this.loadPrediction(); }

  selectStock(symbol: string) {
    this.selectedSymbol = symbol;
    this.loadPrediction();
  }

  loadPrediction() {
    this.loading = true;
    this.error = '';
    this.prediction = null;

    this.api.predictStock(this.selectedSymbol, this.selectedDays).subscribe({
      next: (data) => { this.prediction = data; this.loading = false; },
      error: (err) => { this.error = err.message || 'Prediction failed'; this.loading = false; },
    });
  }
}
