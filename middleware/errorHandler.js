function notFound(req, res) {
  res.status(404).json({ error: "Route not found" });
}

function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  let status = err.status || 500;
  let message = err.message;

  if (err.name === "ValidationError" || err.name === "CastError") {
    status = 400;
  }

  if (err.code === 11000) {
    status = 409;
    message =
      "Duplicate value: " + Object.keys(err.keyPattern || {}).join(", ");
  }

  if (status >= 500) {
    console.error(err);
    if (!err.expose) message = "Internal server error";
  }

  res.status(status).json({ error: message });
}

module.exports = { notFound, errorHandler };
