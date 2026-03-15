import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TradingApiService, PortfolioItem, PortfolioPrediction } from '../../services/trading-api.service';

@Component({
  selector: 'app-portfolio',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="portfolio">
      <div class="page-header">
        <h1>Portfolio Predictor</h1>
        <p>AI-powered 30-day portfolio forecast using Chronos-2</p>
      </div>

      <!-- Add Stock Form -->
      <div class="add-form">
        <h3>Add Stock</h3>
        <div class="form-row">
          <select [(ngModel)]="newItem.symbol" class="form-input">
            <option value="">Select stock…</option>
            <option *ngFor="let s of availableStocks" [value]="s">{{ s }}</option>
          </select>
          <input type="number" [(ngModel)]="newItem.quantity" placeholder="Qty" class="form-input small" min="1"/>
          <input type="number" [(ngModel)]="newItem.avg_price" placeholder="Avg Price (₹)" class="form-input" min="0"/>
          <button class="btn-add" (click)="addStock()" [disabled]="!newItem.symbol">+ Add</button>
        </div>
      </div>

      <!-- Portfolio Table -->
      <div class="portfolio-table" *ngIf="portfolio.length > 0">
        <table>
          <thead>
            <tr>
              <th>Symbol</th><th>Qty</th><th>Avg Price</th><th>Action</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let item of portfolio; let i = index">
              <td class="symbol">{{ item.symbol }}</td>
              <td>{{ item.quantity }}</td>
              <td>₹{{ item.avg_price | number:'1.2-2' }}</td>
              <td><button class="btn-remove" (click)="removeStock(i)">✕</button></td>
            </tr>
          </tbody>
        </table>
        <button class="btn-predict" (click)="runPrediction()" [disabled]="loading">
          {{ loading ? 'Running AI Prediction…' : '🔮 Predict Portfolio' }}
        </button>
      </div>

      <div *ngIf="portfolio.length === 0" class="empty-state">
        Add stocks above to start portfolio prediction.
      </div>

      <!-- Results -->
      <div *ngIf="result" class="results">
        <!-- Summary -->
        <div class="summary-cards">
          <div class="summary-card">
            <div class="s-label">Current Value</div>
            <div class="s-value">₹{{ result.summary.total_current_value | number:'1.0-0' }}</div>
          </div>
          <div class="summary-card highlight">
            <div class="s-label">Predicted (30d)</div>
            <div class="s-value">₹{{ result.summary.total_predicted_value_30d | number:'1.0-0' }}</div>
          </div>
          <div class="summary-card" [class.pos-card]="result.summary.expected_portfolio_return_pct > 0"
               [class.neg-card]="result.summary.expected_portfolio_return_pct < 0">
            <div class="s-label">Expected Return</div>
            <div class="s-value" [class.pos]="result.summary.expected_portfolio_return_pct > 0"
                 [class.neg]="result.summary.expected_portfolio_return_pct < 0">
              {{ result.summary.expected_portfolio_return_pct > 0 ? '+' : '' }}
              {{ result.summary.expected_portfolio_return_pct | number:'1.2-2' }}%
            </div>
          </div>
        </div>

        <!-- Per-stock results -->
        <div class="results-table">
          <table>
            <thead>
              <tr>
                <th>Symbol</th><th>Current ₹</th><th>Predicted ₹</th>
                <th>P&L</th><th>30d Return</th><th>Signal</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let r of result.portfolio">
                <td class="symbol">{{ r.symbol }}</td>
                <td>₹{{ r.current_price | number:'1.2-2' }}</td>
                <td>₹{{ r.predicted_price_30d | number:'1.2-2' }}</td>
                <td [class.pos]="r.pnl >= 0" [class.neg]="r.pnl < 0">
                  {{ r.pnl >= 0 ? '+' : '' }}₹{{ r.pnl | number:'1.0-0' }}
                </td>
                <td [class.pos]="r.expected_return_pct >= 0" [class.neg]="r.expected_return_pct < 0">
                  {{ r.expected_return_pct >= 0 ? '+' : '' }}{{ r.expected_return_pct | number:'1.2-2' }}%
                </td>
                <td>
                  <span class="signal-chip" [ngClass]="r.signal.action.toLowerCase()">
                    {{ r.signal.action }}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .portfolio { padding: 2rem; color: #f1f5f9; max-width: 1200px; margin: 0 auto; }
    .page-header { margin-bottom: 2rem; }
    .page-header h1 { font-size: 2rem; font-weight: 700; margin: 0; }
    .page-header p { color: #64748b; margin: 0.5rem 0 0; }
    .add-form { background: #1e293b; border: 1px solid #334155; border-radius: 12px; padding: 1.5rem; margin-bottom: 1.5rem; }
    .add-form h3 { margin: 0 0 1rem; font-size: 1rem; color: #94a3b8; }
    .form-row { display: flex; gap: 0.75rem; align-items: center; flex-wrap: wrap; }
    .form-input {
      background: #0f172a; border: 1px solid #334155; border-radius: 8px;
      color: #f1f5f9; padding: 0.5rem 0.75rem; flex: 1; min-width: 120px;
    }
    .form-input.small { max-width: 100px; }
    .btn-add {
      background: #3b82f6; color: white; border: none; border-radius: 8px;
      padding: 0.5rem 1.25rem; font-weight: 600; cursor: pointer;
    }
    .btn-add:disabled { opacity: 0.5; cursor: not-allowed; }
    .portfolio-table { background: #1e293b; border: 1px solid #334155; border-radius: 12px; padding: 1.5rem; margin-bottom: 1.5rem; }
    table { width: 100%; border-collapse: collapse; }
    th { text-align: left; padding: 0.75rem 1rem; color: #64748b; font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.05em; border-bottom: 1px solid #334155; }
    td { padding: 0.75rem 1rem; border-bottom: 1px solid #1e293b; font-size: 0.9rem; }
    .symbol { font-weight: 700; color: #3b82f6; }
    .btn-remove { background: transparent; border: 1px solid #475569; color: #94a3b8; border-radius: 6px; padding: 2px 8px; cursor: pointer; }
    .btn-predict {
      margin-top: 1rem; background: linear-gradient(135deg, #3b82f6, #8b5cf6);
      color: white; border: none; border-radius: 10px; padding: 0.75rem 2rem;
      font-weight: 700; font-size: 1rem; cursor: pointer; width: 100%;
    }
    .btn-predict:disabled { opacity: 0.6; cursor: not-allowed; }
    .empty-state { text-align: center; color: #475569; padding: 3rem; }
    .summary-cards { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1rem; margin-bottom: 1.5rem; }
    .summary-card { background: #1e293b; border: 1px solid #334155; border-radius: 12px; padding: 1.25rem; }
    .summary-card.highlight { border-color: #3b82f6; }
    .summary-card.pos-card { border-color: #4ade80; }
    .summary-card.neg-card { border-color: #f87171; }
    .s-label { font-size: 0.75rem; color: #64748b; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 0.5rem; }
    .s-value { font-size: 1.5rem; font-weight: 700; color: #f8fafc; }
    .pos { color: #4ade80; }
    .neg { color: #f87171; }
    .results-table { background: #1e293b; border: 1px solid #334155; border-radius: 12px; padding: 1.5rem; overflow-x: auto; }
    .signal-chip { padding: 3px 10px; border-radius: 999px; font-size: 0.75rem; font-weight: 700; }
    .signal-chip.buy  { background: rgba(74,222,128,0.15); color: #4ade80; }
    .signal-chip.sell { background: rgba(248,113,113,0.15); color: #f87171; }
    .signal-chip.hold { background: rgba(251,191,36,0.15);  color: #fbbf24; }
  `]
})
export class PortfolioComponent {
  availableStocks = ['RELIANCE','TCS','INFY','HDFCBANK','ICICIBANK','HINDUNILVR','SBIN','BAJFINANCE','WIPRO','ADANIENT'];
  portfolio: PortfolioItem[] = [];
  newItem: PortfolioItem = { symbol: '', quantity: 1, avg_price: 0 };
  result: PortfolioPrediction | null = null;
  loading = false;
  error = '';

  constructor(private api: TradingApiService) {}

  addStock() {
    if (!this.newItem.symbol) return;
    this.portfolio.push({ ...this.newItem });
    this.newItem = { symbol: '', quantity: 1, avg_price: 0 };
  }

  removeStock(index: number) {
    this.portfolio.splice(index, 1);
  }

  runPrediction() {
    this.loading = true;
    this.error = '';
    this.api.predictPortfolio(this.portfolio).subscribe({
      next: (data) => { this.result = data; this.loading = false; },
      error: (err) => { this.error = err.message; this.loading = false; },
    });
  }
}
