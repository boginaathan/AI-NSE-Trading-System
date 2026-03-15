/**
 * Prediction Routes - Proxies to Python Chronos-2 service with caching
 */

const express = require("express");
const router = express.Router();
const NodeCache = require("node-cache");
const { pythonClient } = require("../services/python_client");
const { logger } = require("../middleware/logger");

// Cache predictions for 30 minutes (market data doesn't change that fast)
const cache = new NodeCache({ stdTTL: 1800, checkperiod: 120 });

const NSE_STOCKS = [
  "RELIANCE", "TCS", "INFY", "HDFCBANK", "ICICIBANK",
  "HINDUNILVR", "SBIN", "BAJFINANCE", "WIPRO", "ADANIENT",
];

/**
 * GET /api/predict/:symbol
 * Get 30-day AI prediction for a stock
 */
router.get("/:symbol", async (req, res) => {
  const symbol = req.params.symbol.toUpperCase();
  const days = parseInt(req.query.days) || 30;

  if (!NSE_STOCKS.includes(symbol)) {
    return res.status(400).json({
      error: `Symbol '${symbol}' not supported. Supported: ${NSE_STOCKS.join(", ")}`,
    });
  }

  const cacheKey = `predict:${symbol}:${days}`;
  const cached = cache.get(cacheKey);
  if (cached) {
    logger.info(`Cache hit: ${cacheKey}`);
    return res.json({ ...cached, cached: true });
  }

  try {
    logger.info(`Fetching prediction for ${symbol} (${days} days)`);
    const data = await pythonClient.get(`/api/predict/${symbol}`, { params: { days } });

    cache.set(cacheKey, data.data);
    res.json({ ...data.data, cached: false });
  } catch (err) {
    logger.error(`Prediction error for ${symbol}: ${err.message}`);
    res.status(502).json({ error: "Prediction service unavailable", details: err.message });
  }
});

/**
 * GET /api/predict/batch
 * Predict multiple stocks at once
 */
router.post("/batch", async (req, res) => {
  const { symbols, days = 30 } = req.body;

  if (!symbols || !Array.isArray(symbols)) {
    return res.status(400).json({ error: "symbols must be an array" });
  }

  const validSymbols = symbols.filter((s) => NSE_STOCKS.includes(s.toUpperCase()));
  if (validSymbols.length === 0) {
    return res.status(400).json({ error: "No valid symbols provided" });
  }

  try {
    const results = await Promise.allSettled(
      validSymbols.map(async (symbol) => {
        const cacheKey = `predict:${symbol}:${days}`;
        const cached = cache.get(cacheKey);
        if (cached) return { symbol, ...cached, cached: true };

        const resp = await pythonClient.get(`/api/predict/${symbol}`, { params: { days } });
        cache.set(cacheKey, resp.data);
        return { ...resp.data, cached: false };
      })
    );

    const predictions = results
      .filter((r) => r.status === "fulfilled")
      .map((r) => r.value);

    const errors = results
      .filter((r) => r.status === "rejected")
      .map((r, i) => ({ symbol: validSymbols[i], error: r.reason?.message }));

    res.json({ predictions, errors });
  } catch (err) {
    logger.error(`Batch prediction error: ${err.message}`);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
