/**
 * Axios client configured for Python prediction service
 */

const axios = require("axios");

const PYTHON_URL = process.env.PYTHON_SERVICE_URL || "http://localhost:5001";

const pythonClient = axios.create({
  baseURL: PYTHON_URL,
  timeout: 30000,
  headers: { "Content-Type": "application/json" },
});

pythonClient.interceptors.response.use(
  (resp) => resp,
  (err) => {
    const msg = err.response?.data?.error || err.message || "Python service error";
    return Promise.reject(new Error(msg));
  }
);

module.exports = { pythonClient };
