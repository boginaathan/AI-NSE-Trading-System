import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface StockPrediction {
  symbol: string;
  current_price: number;
  predictions: PredictionPoint[];
  signal: TradingSignal;
  prediction_horizon_days: number;
  generated_at: string;
  cached: boolean;
}

export interface PredictionPoint {
  date: string;
  predicted_price: number;
  lower_bound: number;
  upper_bound: number;
}

export interface TradingSignal {
  action: 'BUY' | 'SELL' | 'HOLD';
  strength: string;
  confidence: number;
  score: number;
  predicted_return_30d_pct: number;
  rsi: number;
  reasons: string[];
}

export interface PortfolioItem {
  symbol: string;
  quantity: number;
  avg_price: number;
}

export interface PortfolioPrediction {
  portfolio: PortfolioStockResult[];
  summary: {
    total_current_value: number;
    total_predicted_value_30d: number;
    expected_portfolio_return_pct: number;
  };
  generated_at: string;
}

export interface PortfolioStockResult {
  symbol: string;
  quantity: number;
  avg_price: number;
  current_price: number;
  predicted_price_30d: number;
  current_value: number;
  predicted_value_30d: number;
  pnl: number;
  expected_return_pct: number;
  signal: TradingSignal;
}

@Injectable({ providedIn: 'root' })
export class TradingApiService {
  private baseUrl = environment.apiUrl;

  constructor(private http: HttpClient) {}

  getSupportedStocks(): Observable<{ stocks: string[]; count: number }> {
    return this.http.get<{ stocks: string[]; count: number }>(`${this.baseUrl}/stocks`);
  }

  predictStock(symbol: string, days = 30): Observable<StockPrediction> {
    return this.http.get<StockPrediction>(
      `${this.baseUrl}/predict/${symbol}`,
      { params: { days: days.toString() } }
    );
  }

  predictBatch(symbols: string[], days = 30): Observable<{ predictions: StockPrediction[]; errors: any[] }> {
    return this.http.post<{ predictions: StockPrediction[]; errors: any[] }>(
      `${this.baseUrl}/predict/batch`,
      { symbols, days }
    );
  }

  predictPortfolio(portfolio: PortfolioItem[]): Observable<PortfolioPrediction> {
    return this.http.post<PortfolioPrediction>(
      `${this.baseUrl}/portfolio/predict`,
      { portfolio }
    );
  }
}
