function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  const statusCode = error.statusCode || 500;

  return res.status(statusCode).json({
    error: {
      message: error.message || 'Something went wrong',
      details: error.details || null
    }
  });
}

module.exports = { errorHandler };
