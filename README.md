# 🚀 AI NSE Trading System

> AI-powered NSE stock prediction system using **Amazon Chronos-2** time series model.
> Angular 17 dashboard · Node.js backend · Python Flask prediction service · Docker ready.

---

## 📋 Features

- **Chronos-2 AI Predictions** — 30-day price forecasts with confidence intervals
- **Statistical Fallback** — Works without GPU using Exponential Smoothing + GBM
- **BUY / SELL / HOLD Signals** — Based on RSI, MACD, EMA crossover + AI prediction
- **Portfolio Predictor** — Analyze your full NSE portfolio in one click
- **All Major NSE Stocks** — RELIANCE, TCS, INFY, HDFCBANK, ICICIBANK, SBIN, and more
- **Alpha Vantage Integration** — Real market data (mock data available for demo)
- **Angular 17 Dashboard** — Responsive dark-theme UI with SVG charts
- **Docker Compose** — One-command deployment

---

## 🗂️ Project Structure

```
ai-nse-trading/
├── angular-dashboard/          # Angular 17 frontend
│   ├── src/app/
│   │   ├── components/
│   │   │   ├── dashboard/      # Main price + chart view
│   │   │   ├── portfolio/      # Portfolio predictor
│   │   │   ├── signals/        # All-stocks signal grid
│   │   │   └── stock-chart/    # SVG price chart
│   │   └── services/
│   │       └── trading-api.service.ts
│   └── Dockerfile
├── node-backend/               # Node.js Express API
│   ├── src/
│   │   ├── routes/             # stocks, predictions, portfolio
│   │   ├── services/           # Python HTTP client
│   │   └── middleware/         # Logger
│   └── Dockerfile
├── python-prediction/          # Chronos-2 Flask service
│   ├── app.py                  # Flask app + endpoints
│   ├── predict.py              # Standalone Chronos-2 test script
│   ├── install.py              # Safe dependency installer
│   ├── requirements.txt
│   ├── services/
│   │   ├── chronos_service.py  # Chronos-2 + statistical fallback
│   │   ├── alpha_vantage_service.py
│   │   └── signal_service.py
│   └── Dockerfile
└── docker-compose.yml
```

---

## ✅ Python Version Requirement

> **Python 3.11 is required.** Python 3.12 may work but is untested.
> Python 3.13 and 3.14 are NOT supported — ML packages (numpy, torch, chronos)
> do not have pre-built wheels for these versions yet.

### Install Python 3.11.9 (Windows)

1. Download: https://www.python.org/downloads/release/python-3119/
   → **Windows installer (64-bit)**
2. Run the installer
   - ✅ Check **"Add python.exe to PATH"**
   - Click **Install Now**
3. Verify in a new terminal:
   ```cmd
   python --version
   pip --version
   ```
   Both should show `3.11.x`

> ⚠️ Do NOT install Python from the Microsoft Store — use the official installer above.

---

## ⚡ Quick Start — Python Prediction Service

```cmd
cd python-prediction
```

**Create and activate virtual environment:**
```cmd
python -m venv venv
venv\Scripts\activate
```
You will see `(venv)` at the start of your prompt — this means it's active.

> ⚠️ Always activate the venv before running any pip or python commands.
> If you open a new terminal you must activate again.

**Install dependencies in the correct order:**
```cmd
python -m pip install --upgrade pip
python -m pip install "numpy==1.26.4" --only-binary=:all:
python -m pip install torch --index-url https://download.pytorch.org/whl/cpu --only-binary=:all:
python -m pip install transformers accelerate --only-binary=:all:
python -m pip install chronos-forecasting --only-binary=:all:
python -m pip install flask flask-cors pandas requests gunicorn
```

> ⚠️ Order matters. numpy and torch must be installed before chronos-forecasting.
> Always use `--only-binary=:all:` to avoid source compilation errors.

**Or use the automated installer:**
```cmd
python install.py
```

**Start the service:**
```cmd
python app.py
```
Runs on http://localhost:5001

**Test Chronos-2:**
```cmd
python predict.py "[2800, 2810, 2795, 2830, 2855]"
```

---

## ⚡ Quick Start — Node.js Backend

```cmd
cd node-backend
npm install
copy .env.example .env
npm run dev
```
Runs on http://localhost:3000

---

## ⚡ Quick Start — Angular Dashboard

```cmd
cd angular-dashboard
npm install
npm start
```
Runs on http://localhost:4200

---

## 🐳 Docker (Run All 3 Services Together)

```cmd
cd ai-nse-trading
copy .env.example .env
docker compose up --build
```
Open http://localhost:4200

---

## 🔑 API Keys

| Service | Variable | Where to get |
|---------|----------|-------------|
| Alpha Vantage | `ALPHA_VANTAGE_API_KEY` | https://alphavantage.co — free tier available |

> Without a key the system uses **realistic mock data** (GBM simulation) — perfect for development and testing.

---

## 📡 API Endpoints

### Python Service (port 5001)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Health check |
| GET | `/api/predict/:symbol?days=30` | 30-day AI prediction |
| POST | `/api/portfolio/predict` | Portfolio prediction |
| GET | `/api/stocks` | List supported stocks |

### Node.js Backend (port 3000)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Health check |
| GET | `/api/stocks` | List stocks |
| GET | `/api/predict/:symbol` | Single stock prediction |
| POST | `/api/predict/batch` | Batch predictions |
| POST | `/api/portfolio/predict` | Portfolio prediction |

---

## 📈 Supported NSE Stocks

| Symbol | Company |
|--------|---------|
| RELIANCE | Reliance Industries |
| TCS | Tata Consultancy Services |
| INFY | Infosys |
| HDFCBANK | HDFC Bank |
| ICICIBANK | ICICI Bank |
| HINDUNILVR | Hindustan Unilever |
| SBIN | State Bank of India |
| BAJFINANCE | Bajaj Finance |
| WIPRO | Wipro |
| ADANIENT | Adani Enterprises |

---

## 🔧 Troubleshooting

### `ModuleNotFoundError: No module named 'flask'`
Virtual environment is not activated. Run:
```cmd
venv\Scripts\activate
```

### `error: metadata-generation-failed → numpy`
You are using Python 3.13 or 3.14 which has no numpy wheels.
Downgrade to Python 3.11.9 — see Python Version Requirement above.

### `Windows cannot find pymanager.exe`
Python was installed from the Microsoft Store (broken).
Remove via PowerShell (as Administrator):
```powershell
Get-AppxPackage *PythonSoftwareFoundation* | Remove-AppxPackage
Remove-Item -Recurse -Force "C:\Users\$env:USERNAME\AppData\Local\Python" -ErrorAction SilentlyContinue
```
Then reinstall from python.org.

### `pip` points to wrong Python version
Always use:
```cmd
python -m pip install ...
```
instead of just `pip install ...`

### Chronos model download is slow
The `amazon/chronos-2` model (~300MB) downloads on first run from HuggingFace.
This is normal — it only downloads once and is cached locally.

---

## ⚠️ Disclaimer

This system is for **educational and research purposes only**.
Do not make real investment decisions based solely on AI predictions.
Always consult a SEBI-registered financial advisor.
