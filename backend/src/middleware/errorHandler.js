const logger = require("../lib/logger");

class AppError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

function errorHandler(err, _req, res, _next) {
  if (err.code === "P2002") {
    return res.status(409).json({ error: "A record with this value already exists" });
  }
  if (err.code === "P2025") {
    return res.status(404).json({ error: "Record not found" });
  }

  const status = err.status || 500;
  if (status >= 500) {
    logger.error(err);
  }

  res.status(status).json({ error: status < 500 ? err.message : "Internal server error" });
}

module.exports = { AppError, errorHandler };
