"""
Alpha Vantage API Service for fetching NSE stock data.
Supports both real API calls and mock data for demo/testing.
"""

import requests
import pandas as pd
import numpy as np
import logging
import os
from datetime import datetime, timedelta

logger = logging.getLogger(__name__)


class AlphaVantageService:
    BASE_URL = "https://www.alphavantage.co/query"

    def __init__(self, api_key: str = "demo"):
        self.api_key = api_key
        self.use_mock = api_key in ("demo", "test", "")

    def get_historical_data(self, symbol: str, days: int = 365) -> pd.DataFrame:
        """Fetch historical OHLCV data. Returns mock data if in demo mode."""
        if self.use_mock:
            return self._generate_mock_data(symbol, days)

        try:
            params = {
                "function": "TIME_SERIES_DAILY",
                "symbol": symbol,
                "outputsize": "full",
                "apikey": self.api_key,
            }
            response = requests.get(self.BASE_URL, params=params, timeout=15)
            data = response.json()

            ts = data.get("Time Series (Daily)", {})
            if not ts:
                logger.warning(f"No data from Alpha Vantage for {symbol}, using mock")
                return self._generate_mock_data(symbol, days)

            rows = []
            for date_str, values in sorted(ts.items())[-days:]:
                rows.append({
                    "date": datetime.strptime(date_str, "%Y-%m-%d"),
                    "open": float(values["1. open"]),
                    "high": float(values["2. high"]),
                    "low": float(values["3. low"]),
                    "close": float(values["4. close"]),
                    "volume": int(values["5. volume"]),
                })

            df = pd.DataFrame(rows).set_index("date")
            return df

        except Exception as e:
            logger.error(f"Alpha Vantage API error for {symbol}: {e}")
            return self._generate_mock_data(symbol, days)

    def _generate_mock_data(self, symbol: str, days: int = 365) -> pd.DataFrame:
        """Generate realistic mock NSE stock data using GBM simulation."""
        np.random.seed(hash(symbol) % (2**31))

        # Realistic base prices for known NSE stocks
        base_prices = {
            "RELIANCE": 2800.0,
            "TCS": 3800.0,
            "INFY": 1600.0,
            "HDFCBANK": 1650.0,
            "ICICIBANK": 1100.0,
            "HINDUNILVR": 2400.0,
            "SBIN": 780.0,
            "BAJFINANCE": 6900.0,
            "WIPRO": 480.0,
            "ADANIENT": 2600.0,
        }
        start_price = base_prices.get(symbol, 1000.0)

        # Geometric Brownian Motion
        dt = 1 / 252
        mu = 0.12   # 12% annual return
        sigma = 0.22  # 22% annual volatility
        prices = [start_price]

        for _ in range(days - 1):
            shock = np.random.normal(0, 1)
            daily_return = np.exp((mu - 0.5 * sigma**2) * dt + sigma * np.sqrt(dt) * shock)
            prices.append(prices[-1] * daily_return)

        dates = [datetime.now() - timedelta(days=days - i) for i in range(days)]
        closes = np.array(prices)
        opens = closes * (1 + np.random.uniform(-0.005, 0.005, days))
        highs = np.maximum(opens, closes) * (1 + np.random.uniform(0, 0.01, days))
        lows = np.minimum(opens, closes) * (1 - np.random.uniform(0, 0.01, days))
        volumes = np.random.randint(500_000, 5_000_000, days)

        df = pd.DataFrame({
            "date": dates,
            "open": np.round(opens, 2),
            "high": np.round(highs, 2),
            "low": np.round(lows, 2),
            "close": np.round(closes, 2),
            "volume": volumes,
        }).set_index("date")

        return df
