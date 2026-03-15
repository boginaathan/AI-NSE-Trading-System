"""
predict.py — Standalone Chronos-2 test script.
Usage:
    python predict.py '[2800, 2810, 2795, 2830, ...]'

The JSON array should be a list of historical closing prices.
Returns a JSON array of shape [num_samples, 30] — 30-day forecast samples.
"""

import sys
import json
import torch
import numpy as np
from chronos import ChronosPipeline

if len(sys.argv) < 2:
    print("Usage: python predict.py '<json_price_array>'", file=sys.stderr)
    sys.exit(1)

# Load model
pipeline = ChronosPipeline.from_pretrained(
    "amazon/chronos-2",
    device_map="cpu",
    torch_dtype=torch.float32,
)

# Parse input prices
data = json.loads(sys.argv[1])

# Chronos-2 expects `target` as a list of 1-D tensors
context = [torch.tensor(data, dtype=torch.float32)]

# Run prediction — returns shape (1, num_samples, prediction_length)
forecast = pipeline.predict(
    target=context,
    prediction_length=30,
)

# forecast[0] → (num_samples, 30)
samples = forecast[0].numpy()

# Output summary (mean + 10th/90th percentile per day)
result = {
    "mean":  np.round(samples.mean(axis=0),  2).tolist(),
    "lower": np.round(np.percentile(samples, 10, axis=0), 2).tolist(),
    "upper": np.round(np.percentile(samples, 90, axis=0), 2).tolist(),
    "raw_samples": np.round(samples, 2).tolist(),   # full sample matrix
}

print(json.dumps(result, indent=2))
