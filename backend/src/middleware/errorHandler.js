export function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

export function notFoundHandler(req, res) {
  res.status(404).json({
    error: 'Not Found',
    message: `Route ${req.method} ${req.originalUrl} does not exist.`,
  });
}

export function errorHandler(err, req, res, _next) {
  const isDbConnectionErr = ['ECONNREFUSED', 'ETIMEDOUT', 'ENOTFOUND', '57P01'].includes(err.code);
  const status = isDbConnectionErr ? 503 : (err.statusCode || err.status || 500);
  const isServerError = status >= 500;

  if (isServerError) {
    console.error(`[ERROR] ${req.method} ${req.originalUrl}:`, err);
  }

  res.status(status).json({
    error: isDbConnectionErr
      ? 'DATABASE_UNAVAILABLE'
      : (err.code || (isServerError ? 'INTERNAL_SERVER_ERROR' : 'REQUEST_ERROR')),
    message: isDbConnectionErr
      ? 'Database service is temporarily unavailable.'
      : isServerError && process.env.NODE_ENV === 'production'
        ? 'An unexpected server error occurred.'
        : err.message || 'Request failed.',
    ...(err.details ? { details: err.details } : {}),
  });
}
