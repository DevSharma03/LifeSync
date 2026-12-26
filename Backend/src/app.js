import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import rateLimit from "express-rate-limit";
import mongoose from "mongoose";
import { readFileSync } from "node:fs";

import authRoutes from "./routes/auth.routes.js";
import userRoutes from "./routes/user.routes.js";
import lifesyncRoutes from "./routes/lifesync.routes.js";
import trackerRoutes from "./routes/tracker.routes.js";
import financeRoutes from "./routes/finance.routes.js";
import { errorHandler } from "./middlewares/error.middleware.js";

const app = express();

const origins = (process.env.CORS_ORIGIN || "http://localhost:3000,http://127.0.0.1:3000")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

app.use(helmet());
app.use(cors({ origin: origins, credentials: true }));
app.use((req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});
// tracker payloads may be up to 200KB (enforced in controller); everything else 100kb
app.use("/api/tracker", express.json({ limit: "256kb" }));
app.use(express.json({ limit: "100kb" }));
// One JSON line per request in production (greppable in free-tier log viewers); readable format locally.
const jsonLog = (t, req, res) =>
  JSON.stringify({ t: new Date().toISOString(), method: req.method, url: req.originalUrl, status: res.statusCode, ms: Math.round(Number(t["response-time"](req, res))) });
if (process.env.NODE_ENV !== "test") app.use(morgan(process.env.NODE_ENV === "production" ? jsonLog : "dev"));

// 503 when Mongo is down so uptime monitors and the container healthcheck notice.
app.get("/health", (req, res) => {
  const db = mongoose.connection.readyState === 1;
  res.status(db ? 200 : 503).json({ status: db ? "ok" : "degraded", db, uptime: Math.round(process.uptime()) });
});

const openapi = readFileSync(new URL("./openapi.yaml", import.meta.url), "utf8");
app.get("/openapi.yaml", (req, res) => res.type("text/yaml").send(openapi));

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  // 20 per 15 min in production; relaxed locally so repeated testing does not lock you out
  limit: Number(process.env.AUTH_RATE_LIMIT) || (process.env.NODE_ENV === "production" ? 20 : 200),
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many attempts, try again later" },
});

app.use("/api/auth", authLimiter, authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/lifesync", lifesyncRoutes);
app.use("/api/tracker", trackerRoutes);
app.use("/api/finance", financeRoutes);

app.use(errorHandler);

export default app;
