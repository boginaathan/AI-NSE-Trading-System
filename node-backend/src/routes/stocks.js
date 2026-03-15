/**
 * Stocks Routes - Market data and stock info
 */

const express = require("express");
const router = express.Router();
const { pythonClient } = require("../services/python_client");
const { logger } = require("../middleware/logger");

/** GET /api/stocks - List all supported NSE stocks */
router.get("/", async (req, res) => {
  try {
    const resp = await pythonClient.get("/api/stocks");
    res.json(resp.data);
  } catch {
    // Fallback if Python service is down
    res.json({
      stocks: ["RELIANCE","TCS","INFY","HDFCBANK","ICICIBANK","HINDUNILVR","SBIN","BAJFINANCE","WIPRO","ADANIENT"],
      count: 10,
    });
  }
});

/** GET /api/stocks/:symbol/quote - Get current quote */
router.get("/:symbol/quote", async (req, res) => {
  const symbol = req.params.symbol.toUpperCase();
  try {
    const resp = await pythonClient.get(`/api/predict/${symbol}`, { params: { days: 1 } });
    const data = resp.data;
    res.json({
      symbol,
      current_price: data.current_price,
      signal: data.signal,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    logger.error(`Quote error for ${symbol}: ${err.message}`);
    res.status(502).json({ error: "Could not fetch quote", details: err.message });
  }
});

module.exports = router;
