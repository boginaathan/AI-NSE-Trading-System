import { Component, Input, OnChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { StockPrediction } from '../../services/trading-api.service';

@Component({
  selector: 'app-stock-chart',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="chart-container">
      <div class="chart-header">
        <h3>{{ symbol }} — 30-Day AI Price Forecast</h3>
        <div class="chart-legend">
          <span class="legend-item pred">── Predicted</span>
          <span class="legend-item band">▓ Confidence Band</span>
        </div>
      </div>
      <div class="chart-area">
        <svg [attr.viewBox]="'0 0 ' + svgWidth + ' ' + svgHeight" preserveAspectRatio="none" class="chart-svg">
          <!-- Grid lines -->
          <g class="grid">
            <line *ngFor="let y of gridYs" [attr.x1]="padding" [attr.x2]="svgWidth - padding"
                  [attr.y1]="y" [attr.y2]="y" stroke="#1e293b" stroke-width="1"/>
          </g>
          <!-- Confidence band -->
          <polygon *ngIf="bandPoints" [attr.points]="bandPoints"
                   fill="rgba(59,130,246,0.12)" stroke="none"/>
          <!-- Prediction line -->
          <polyline *ngIf="predLine" [attr.points]="predLine"
                    fill="none" stroke="#3b82f6" stroke-width="2.5" stroke-linejoin="round"/>
          <!-- Upper/lower dashed -->
          <polyline *ngIf="upperLine" [attr.points]="upperLine"
                    fill="none" stroke="#3b82f6" stroke-width="1" stroke-dasharray="4 4" opacity="0.5"/>
          <polyline *ngIf="lowerLine" [attr.points]="lowerLine"
                    fill="none" stroke="#3b82f6" stroke-width="1" stroke-dasharray="4 4" opacity="0.5"/>
          <!-- Data points -->
          <circle *ngFor="let p of chartPoints; let i = index"
                  [attr.cx]="p.x" [attr.cy]="p.y" r="3"
                  fill="#3b82f6" stroke="#0f172a" stroke-width="1.5">
                  <ng-container *ngIf="prediction && prediction.predictions"><title>{{ prediction.predictions[i].date }} : ₹{{ prediction.predictions[i].predicted_price }}</title></ng-container>
          </circle>
          <!-- Y-axis labels -->
          <text *ngFor="let label of yLabels"
                [attr.x]="padding - 8" [attr.y]="label.y + 4"
                text-anchor="end" fill="#475569" font-size="11">₹{{ label.value }}</text>
          <!-- X-axis labels -->
          <text *ngFor="let label of xLabels"
                [attr.x]="label.x" [attr.y]="svgHeight - 8"
                text-anchor="middle" fill="#475569" font-size="10">{{ label.text }}</text>
        </svg>
      </div>
    </div>
  `,
  styles: [`
    .chart-container { background: #1e293b; border: 1px solid #334155; border-radius: 16px; padding: 1.5rem; margin-bottom: 1.5rem; }
    .chart-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; }
    .chart-header h3 { margin: 0; color: #f1f5f9; font-size: 1rem; font-weight: 600; }
    .chart-legend { display: flex; gap: 1rem; font-size: 0.75rem; }
    .legend-item { color: #64748b; }
    .legend-item.pred { color: #3b82f6; }
    .chart-area { width: 100%; }
    .chart-svg { width: 100%; height: 320px; display: block; }
  `]
})
export class StockChartComponent implements OnChanges {
  @Input() prediction: StockPrediction | null = null;
  @Input() symbol = '';

  svgWidth = 900;
  svgHeight = 300;
  padding = 64;

  predLine = '';
  upperLine = '';
  lowerLine = '';
  bandPoints = '';
  chartPoints: { x: number; y: number }[] = [];
  gridYs: number[] = [];
  yLabels: { y: number; value: string }[] = [];
  xLabels: { x: number; text: string }[] = [];

  ngOnChanges() {
    if (!this.prediction?.predictions?.length) return;
    this.buildChart();
  }

  buildChart() {
    const preds = this.prediction!.predictions;
    const n = preds.length;

    const allPrices = [
      ...preds.map(p => p.predicted_price),
      ...preds.map(p => p.lower_bound),
      ...preds.map(p => p.upper_bound),
    ];
    const minP = Math.min(...allPrices) * 0.998;
    const maxP = Math.max(...allPrices) * 1.002;

    const W = this.svgWidth - this.padding * 2;
    const H = this.svgHeight - this.padding;

    const xOf = (i: number) => this.padding + (i / (n - 1)) * W;
    const yOf = (v: number) => this.padding / 2 + H * (1 - (v - minP) / (maxP - minP));

    this.chartPoints = preds.map((p, i) => ({ x: xOf(i), y: yOf(p.predicted_price) }));

    this.predLine = this.chartPoints.map(p => `${p.x},${p.y}`).join(' ');
    this.upperLine = preds.map((p, i) => `${xOf(i)},${yOf(p.upper_bound)}`).join(' ');
    this.lowerLine = preds.map((p, i) => `${xOf(i)},${yOf(p.lower_bound)}`).join(' ');

    const upperPts = preds.map((p, i) => `${xOf(i)},${yOf(p.upper_bound)}`);
    const lowerPtsRev = [...preds].reverse().map((p, i) => `${xOf(n - 1 - i)},${yOf(p.lower_bound)}`);
    this.bandPoints = [...upperPts, ...lowerPtsRev].join(' ');

    // Grid & labels
    const steps = 5;
    this.gridYs = [];
    this.yLabels = [];
    for (let i = 0; i <= steps; i++) {
      const val = minP + (maxP - minP) * (i / steps);
      const y = yOf(val);
      this.gridYs.push(y);
      this.yLabels.push({ y, value: val.toFixed(0) });
    }

    // X labels: every 5th day
    this.xLabels = preds
      .filter((_, i) => i % 5 === 0 || i === n - 1)
      .map((p, _, arr) => {
        const origIdx = preds.indexOf(p);
        return { x: xOf(origIdx), text: p.date.slice(5) };
      });
  }
}
