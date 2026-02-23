const ApiError = require('../utils/apiError');

const globalError = (err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    err = new ApiError({
      message: 'Invalid JSON payload',
      statusCode: 400,
      code: 'BAD_REQUEST',
      correlationId: req.correlationId
    });
  }

  err.statusCode = err.statusCode || 500;
  err.status = err.statusCode < 500 ? 'fail' : 'error';
  err.message = err.message || 'Something went wrong';
  err.code = err.code || (err.statusCode < 500 ? 'BAD_REQUEST' : 'SERVER_ERROR');
  err.correlationId = req.correlationId;

  console.error('[ERROR]', {
    correlationId: req.correlationId,
    message: err.message,
    stack: err.stack,
    path: req.originalUrl,
    method: req.method,
    isOperational: err.isOperational || false,
    code: err.code
  });

  res.status(err.statusCode).json({
    status: err.status,
    code: err.code,
    message: err.message,
    correlationId: err.correlationId
  });
};

module.exports = globalError;