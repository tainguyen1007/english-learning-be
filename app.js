const express = require("express");
const cors = require("cors");
const registerRoutes = require("./routes");
const { notFound, errorHandler } = require("./middleware/errorHandler");

const app = express();

app.disable("x-powered-by");
app.use(cors({ origin: process.env.CLIENT_ORIGIN || "http://localhost:3000" }));

app.use(express.json({ limit: "1mb" }));

app.get("/health", (req, res) => res.json({ status: "ok" }));

registerRoutes(app);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
