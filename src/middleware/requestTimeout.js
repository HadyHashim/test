const ApiError = require('../utils/apiError');

module.exports = (timeoutMs = 30000) => (req, res, next) => {
  const timeout = setTimeout(() => {
    if (!res.headersSent) {
      next(new ApiError({
        message: `Request timed out after ${timeoutMs}ms`,
        statusCode: 504,
        code: 'REQUEST_TIMEOUT',
        correlationId: req.correlationId
      }));
    }
  }, timeoutMs);

  const clear = () => clearTimeout(timeout);

  res.on('finish', clear);
  res.on('close', clear);

  next();
};