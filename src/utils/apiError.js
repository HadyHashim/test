class ApiError extends Error {
  constructor({ message, statusCode = 500, code = null, correlationId = null }) {
    super(message);
    this.statusCode = statusCode;
    this.status = statusCode >= 400 && statusCode < 500 ? 'fail' : 'error';
    this.code = code || (statusCode >= 400 && statusCode < 500 ? 'BAD_REQUEST' : 'SERVER_ERROR');
    this.correlationId = correlationId;
    this.isOperational = true;
  }
}
module.exports = ApiError;
