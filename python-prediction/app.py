"""
AI NSE Trading System - Python Chronos-2 Prediction Service
Provides 30-day stock price predictions using Amazon Chronos-2
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
import numpy as np
import pandas as pd
from datetime import datetime, timedelta
import logging
import os
from services.chronos_service import ChronosPredictor
from services.alpha_vantage_service import AlphaVantageService
from services.signal_service import SignalGenerator

app = Flask(__name__)
CORS(app)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Initialize services
predictor = ChronosPredictor()
av_service = AlphaVantageService(api_key=os.getenv("ALPHA_VANTAGE_API_KEY", "demo"))
signal_gen = SignalGenerator()

NSE_STOCKS = {
    "RELIANCE": "RELIANCE.BSE",
    "TCS": "TCS.BSE",
    "INFY": "INFY.BSE",
    "HDFCBANK": "HDFCBANK.BSE",
    "ICICIBANK": "ICICIBANK.BSE",
    "HINDUNILVR": "HINDUNILVR.BSE",
    "SBIN": "SBIN.BSE",
    "BAJFINANCE": "BAJFINANCE.BSE",
    "WIPRO": "WIPRO.BSE",
    "ADANIENT": "ADANIENT.BSE",
}


@app.route("/health", methods=["GET"])
def health():
    return jsonify({"status": "ok", "service": "chronos-prediction", "version": "1.0.0"})


@app.route("/api/predict/<symbol>", methods=["GET"])
def predict_stock(symbol):
    """Predict 30-day prices for a given NSE stock symbol."""
    try:
        symbol = symbol.upper()
        days = int(request.args.get("days", 30))

        logger.info(f"Predicting {symbol} for {days} days")

        # Fetch historical data
        hist_data = av_service.get_historical_data(symbol)
        if hist_data is None or hist_data.empty:
            return jsonify({"error": f"No data found for {symbol}"}), 404

        # Run Chronos-2 prediction
        predictions = predictor.predict(hist_data["close"].values, horizon=days)

        # Generate trading signals
        current_price = float(hist_data["close"].iloc[-1])
        signal = signal_gen.generate_signal(hist_data, predictions)

        # Build response
        future_dates = [
            (datetime.now() + timedelta(days=i + 1)).strftime("%Y-%m-%d")
            for i in range(days)
        ]

        return jsonify({
            "symbol": symbol,
            "current_price": current_price,
            "predictions": [
                {
                    "date": date,
                    "predicted_price": round(float(price), 2),
                    "lower_bound": round(float(lb), 2),
                    "upper_bound": round(float(ub), 2),
                }
                for date, price, lb, ub in zip(
                    future_dates,
                    predictions["mean"],
                    predictions["lower"],
                    predictions["upper"],
                )
            ],
            "signal": signal,
            "prediction_horizon_days": days,
            "generated_at": datetime.now().isoformat(),
        })

    except Exception as e:
        logger.error(f"Prediction error for {symbol}: {str(e)}")
        return jsonify({"error": str(e)}), 500


@app.route("/api/portfolio/predict", methods=["POST"])
def predict_portfolio():
    """Predict 30-day performance for a portfolio of stocks."""
    try:
        data = request.get_json()
        portfolio = data.get("portfolio", [])  # [{symbol, quantity, avg_price}]

        if not portfolio:
            return jsonify({"error": "Portfolio is empty"}), 400

        results = []
        total_current = 0
        total_predicted = 0

        for item in portfolio:
            symbol = item["symbol"].upper()
            quantity = item.get("quantity", 1)
            avg_price = item.get("avg_price", 0)

            hist_data = av_service.get_historical_data(symbol)
            if hist_data is None or hist_data.empty:
                continue

            predictions = predictor.predict(hist_data["close"].values, horizon=30)
            current_price = float(hist_data["close"].iloc[-1])
            predicted_price_30d = float(predictions["mean"][-1])
            signal = signal_gen.generate_signal(hist_data, predictions)

            current_value = current_price * quantity
            predicted_value = predicted_price_30d * quantity
            pnl = (current_price - avg_price) * quantity if avg_price > 0 else 0

            total_current += current_value
            total_predicted += predicted_value

            results.append({
                "symbol": symbol,
                "quantity": quantity,
                "avg_price": avg_price,
                "current_price": round(current_price, 2),
                "predicted_price_30d": round(predicted_price_30d, 2),
                "current_value": round(current_value, 2),
                "predicted_value_30d": round(predicted_value, 2),
                "pnl": round(pnl, 2),
                "expected_return_pct": round(
                    ((predicted_price_30d - current_price) / current_price) * 100, 2
                ),
                "signal": signal,
            })

        portfolio_return_pct = (
            ((total_predicted - total_current) / total_current) * 100
            if total_current > 0
            else 0
        )

        return jsonify({
            "portfolio": results,
            "summary": {
                "total_current_value": round(total_current, 2),
                "total_predicted_value_30d": round(total_predicted, 2),
                "expected_portfolio_return_pct": round(portfolio_return_pct, 2),
            },
            "generated_at": datetime.now().isoformat(),
        })

    except Exception as e:
        logger.error(f"Portfolio prediction error: {str(e)}")
        return jsonify({"error": str(e)}), 500


@app.route("/api/stocks", methods=["GET"])
def list_stocks():
    """Return supported NSE stocks."""
    return jsonify({"stocks": list(NSE_STOCKS.keys()), "count": len(NSE_STOCKS)})


if __name__ == "__main__":
    port = int(os.getenv("PORT", 5001))
    app.run(host="0.0.0.0", port=port, debug=False)
