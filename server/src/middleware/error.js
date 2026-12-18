export function notFound(req, res) {
  res.status(404).json({ message: "Not found" });
}

export function errorHandler(err, req, res, next) {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ message: "Request body must be JSON." });
  }

  if (err.type === "entity.too.large") {
    return res.status(413).json({ message: "Request body is too large." });
  }

  if (err.code === 11000) {
    return res.status(409).json({ message: "An account with this email already exists." });
  }

  const status = err.status || 500;
  if (status === 500) {
    console.error(err.stack || err.name || "Internal server error");
  }

  const message = status === 500 ? "Internal server error" : err.message;
  res.status(status).json({ message });
}
