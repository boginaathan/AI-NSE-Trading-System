/**
 * AI NSE Trading System - Node.js Backend API
 * Express server that bridges Angular frontend ↔ Python prediction service
 */

require("dotenv").config();
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const rateLimit = require("express-rate-limit");

const stockRoutes = require("./routes/stocks");
const predictionRoutes = require("./routes/predictions");
const portfolioRoutes = require("./routes/portfolio");
const { logger } = require("./middleware/logger");

const app = express();
const PORT = process.env.PORT || 3000;

// Security & Middleware
app.use(helmet());
app.use(cors({ origin: process.env.CORS_ORIGIN || "http://localhost:4200" }));
app.use(express.json({ limit: "10mb" }));
app.use(morgan("combined", { stream: { write: (msg) => logger.info(msg.trim()) } }));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,
  message: { error: "Too many requests. Please try again later." },
});
app.use("/api/", limiter);

// Routes
app.use("/api/stocks", stockRoutes);
app.use("/api/predict", predictionRoutes);
app.use("/api/portfolio", portfolioRoutes);

// Health check
app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    service: "nse-trading-backend",
    version: "1.0.0",
    timestamp: new Date().toISOString(),
    python_service: process.env.PYTHON_SERVICE_URL || "http://localhost:5001",
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: "Route not found" });
});

// Error handler
app.use((err, req, res, next) => {
  logger.error(`Unhandled error: ${err.message}`);
  res.status(500).json({ error: "Internal server error" });
});

app.listen(PORT, () => {
  logger.info(`NSE Trading Backend running on port ${PORT}`);
  logger.info(`Python service: ${process.env.PYTHON_SERVICE_URL || "http://localhost:5001"}`);
});

module.exports = app;
