/**
 * Portfolio Routes - Portfolio analysis and prediction
 */

const express = require("express");
const router = express.Router();
const { pythonClient } = require("../services/python_client");
const { logger } = require("../middleware/logger");

/**
 * POST /api/portfolio/predict
 * Body: { portfolio: [{symbol, quantity, avg_price}] }
 */
router.post("/predict", async (req, res) => {
  const { portfolio } = req.body;

  if (!portfolio || !Array.isArray(portfolio) || portfolio.length === 0) {
    return res.status(400).json({ error: "portfolio must be a non-empty array" });
  }

  // Validate each item
  for (const item of portfolio) {
    if (!item.symbol || typeof item.quantity !== "number" || item.quantity <= 0) {
      return res.status(400).json({
        error: "Each portfolio item must have: symbol (string), quantity (number > 0)",
      });
    }
  }

  try {
    logger.info(`Portfolio predict: ${portfolio.map((p) => p.symbol).join(", ")}`);
    const resp = await pythonClient.post("/api/portfolio/predict", { portfolio });
    res.json(resp.data);
  } catch (err) {
    logger.error(`Portfolio prediction error: ${err.message}`);
    res.status(502).json({ error: "Portfolio prediction failed", details: err.message });
  }
});

module.exports = router;
