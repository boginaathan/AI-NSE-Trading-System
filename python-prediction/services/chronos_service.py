"""
Chronos-2 Time Series Prediction Service
Uses Amazon's Chronos-2 model for NSE stock price forecasting.
Matches the predict.py usage pattern with correct pipeline API.
Falls back to statistical methods if model is unavailable.
"""

import numpy as np
import logging
from typing import Dict, List

logger = logging.getLogger(__name__)

# Model name — matches user's predict.py exactly
CHRONOS_MODEL = "amazon/chronos-2"


class ChronosPredictor:
    def __init__(self, model_id: str = CHRONOS_MODEL):
        self.model_id = model_id
        self.pipeline = None
        self._load_model()

    def _load_model(self):
        """
        Load Chronos-2 pipeline.
        Mirrors the pattern from predict.py:
            pipeline = ChronosPipeline.from_pretrained("amazon/chronos-2")
        Falls back to statistical forecasting if not installed.
        """
        try:
            from chronos import ChronosPipeline
            import torch

            device = "cuda" if torch.cuda.is_available() else "cpu"
            dtype = torch.bfloat16 if device == "cuda" else torch.float32

            logger.info(f"Loading {self.model_id} on {device}…")
            self.pipeline = ChronosPipeline.from_pretrained(
                self.model_id,
                device_map=device,
                torch_dtype=dtype,
            )
            logger.info(f"Chronos-2 loaded successfully ({device})")

        except ImportError:
            logger.warning(
                "chronos-forecasting not installed — using statistical fallback.\n"
                "  Install with: pip install chronos-forecasting torch"
            )
            self.pipeline = None
        except Exception as e:
            logger.warning(f"Chronos-2 load failed ({e}) — using statistical fallback")
            self.pipeline = None

    @property
    def model_name(self) -> str:
        return self.model_id if self.pipeline is not None else "statistical-fallback"

    def predict(self, prices: np.ndarray, horizon: int = 30) -> Dict[str, List[float]]:
        """
        Predict future prices.
        Returns dict with 'mean', 'lower', 'upper' arrays of length=horizon.
        """
        if self.pipeline is not None:
            return self._chronos_predict(prices, horizon)
        return self._statistical_predict(prices, horizon)

    def _chronos_predict(self, prices: np.ndarray, horizon: int) -> Dict[str, List[float]]:
        """
        Run Chronos-2 inference.

        Correct pipeline.predict() signature:
            forecast = pipeline.predict(
                target=context,          # list[tensor] or single tensor
                prediction_length=30
            )
            # Returns: tensor of shape (batch, num_samples, horizon)

        This matches the user's predict.py approach:
            forecast = pipeline.predict(target=data, prediction_length=30)
        """
        try:
            import torch

            # Chronos-2 expects `target` as a list of 1-D tensors (one per series)
            # Use up to 512 context points (model's receptive limit)
            context_array = np.array(prices[-512:], dtype=np.float32)
            context = [torch.tensor(context_array)]   # list[Tensor] — matches predict.py

            # predict() returns shape: (1, num_samples, horizon)
            forecast = self.pipeline.predict(
                target=context,
                prediction_length=horizon,
            )

            # Extract the single-series samples → shape (num_samples, horizon)
            samples = forecast[0].numpy()

            mean  = samples.mean(axis=0).tolist()
            lower = np.percentile(samples, 10, axis=0).tolist()
            upper = np.percentile(samples, 90, axis=0).tolist()

            # Clamp to non-negative (prices can't go below 0)
            mean  = [max(0.0, round(v, 2)) for v in mean]
            lower = [max(0.0, round(v, 2)) for v in lower]
            upper = [max(0.0, round(v, 2)) for v in upper]

            return {"mean": mean, "lower": lower, "upper": upper, "model": self.model_name}

        except Exception as e:
            logger.error(f"Chronos-2 inference failed: {e} — falling back to statistical")
            return self._statistical_predict(prices, horizon)

    def _statistical_predict(self, prices: np.ndarray, horizon: int) -> Dict[str, List[float]]:
        """
        Statistical fallback: combines exponential smoothing + drift + volatility bands.
        """
        prices = np.array(prices, dtype=float)
        n = len(prices)

        # Exponential smoothing
        alpha = 0.3
        smoothed = np.zeros(n)
        smoothed[0] = prices[0]
        for i in range(1, n):
            smoothed[i] = alpha * prices[i] + (1 - alpha) * smoothed[i - 1]

        # Drift (trend) from last 20 days
        lookback = min(20, n - 1)
        drift = (prices[-1] - prices[-1 - lookback]) / lookback

        # Volatility from last 30 days
        returns = np.diff(prices[-31:]) / prices[-31:-1]
        daily_vol = returns.std() if len(returns) > 1 else 0.01

        # Project forward
        last_price = float(smoothed[-1])
        mean_preds, lower_preds, upper_preds = [], [], []

        for i in range(1, horizon + 1):
            mean_price = last_price + drift * i
            uncertainty = daily_vol * last_price * np.sqrt(i)
            mean_preds.append(round(mean_price, 2))
            lower_preds.append(round(mean_price - 1.645 * uncertainty, 2))
            upper_preds.append(round(mean_price + 1.645 * uncertainty, 2))

        return {
            "mean": mean_preds,
            "lower": lower_preds,
            "upper": upper_preds,
            "model": "statistical-fallback",
        }
