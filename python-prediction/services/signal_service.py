"""
Trading Signal Generator - BUY / SELL / HOLD signals
Uses technical indicators combined with Chronos predictions.
"""

import numpy as np
import pandas as pd
from typing import Dict


class SignalGenerator:
    def generate_signal(self, hist_data: pd.DataFrame, predictions: dict) -> Dict:
        """
        Generate BUY/SELL/HOLD signal based on:
        - RSI (14-day)
        - MACD
        - EMA 20/50 crossover
        - Predicted 30-day return
        """
        closes = hist_data["close"].values
        score = 0
        reasons = []

        # --- RSI ---
        rsi = self._rsi(closes)
        if rsi < 35:
            score += 2
            reasons.append(f"RSI oversold ({rsi:.1f})")
        elif rsi > 65:
            score -= 2
            reasons.append(f"RSI overbought ({rsi:.1f})")
        else:
            reasons.append(f"RSI neutral ({rsi:.1f})")

        # --- MACD ---
        macd_line, signal_line = self._macd(closes)
        if macd_line > signal_line:
            score += 1
            reasons.append("MACD bullish crossover")
        else:
            score -= 1
            reasons.append("MACD bearish")

        # --- EMA Crossover ---
        ema20 = self._ema(closes, 20)
        ema50 = self._ema(closes, 50)
        if ema20 > ema50:
            score += 1
            reasons.append("EMA20 above EMA50 (uptrend)")
        else:
            score -= 1
            reasons.append("EMA20 below EMA50 (downtrend)")

        # --- Chronos prediction return ---
        current = float(closes[-1])
        predicted_30d = float(predictions["mean"][-1])
        pred_return_pct = ((predicted_30d - current) / current) * 100

        if pred_return_pct > 5:
            score += 2
            reasons.append(f"AI predicts +{pred_return_pct:.1f}% in 30 days")
        elif pred_return_pct < -5:
            score -= 2
            reasons.append(f"AI predicts {pred_return_pct:.1f}% in 30 days")
        else:
            reasons.append(f"AI predicts flat ({pred_return_pct:.1f}%)")

        # --- Determine signal ---
        if score >= 3:
            action = "BUY"
            strength = "Strong" if score >= 5 else "Moderate"
        elif score <= -3:
            action = "SELL"
            strength = "Strong" if score <= -5 else "Moderate"
        else:
            action = "HOLD"
            strength = "Neutral"

        confidence = min(abs(score) / 6 * 100, 95)

        return {
            "action": action,
            "strength": strength,
            "confidence": round(confidence, 1),
            "score": score,
            "predicted_return_30d_pct": round(pred_return_pct, 2),
            "rsi": round(rsi, 2),
            "reasons": reasons,
        }

    def _rsi(self, prices: np.ndarray, period: int = 14) -> float:
        deltas = np.diff(prices[-period * 2:])
        gains = np.where(deltas > 0, deltas, 0)
        losses = np.where(deltas < 0, -deltas, 0)
        avg_gain = gains[-period:].mean()
        avg_loss = losses[-period:].mean()
        if avg_loss == 0:
            return 100.0
        rs = avg_gain / avg_loss
        return 100 - (100 / (1 + rs))

    def _ema(self, prices: np.ndarray, period: int) -> float:
        prices = prices[-period * 2:]
        k = 2 / (period + 1)
        ema = prices[0]
        for p in prices[1:]:
            ema = p * k + ema * (1 - k)
        return ema

    def _macd(self, prices: np.ndarray):
        ema12 = self._ema(prices, 12)
        ema26 = self._ema(prices, 26)
        macd_line = ema12 - ema26
        # Signal: 9-day EMA of MACD (simplified)
        signal = macd_line * 0.9
        return macd_line, signal
