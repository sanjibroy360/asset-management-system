import express from "express";
import type { AppConfig } from "./config/env.js";
import { errorHandler, requestId } from "./http/errors.js";
import { requireAuth } from "./http/require-auth.js";
import { trustProxySetting } from "./modules/auth/login-limit.js";
import { createAssetsRouter } from "./routes/assets.js";
import { createAuditRouter } from "./routes/audit.js";
import { createAuthRouter } from "./routes/auth.js";
import { messageRouter } from "./routes/message.js";
import { createReadingsRouter } from "./routes/readings.js";
import { createRulesRouter } from "./routes/rules.js";

export type AppDeps = {
  clock: () => Date;
  config: AppConfig;
};

const defaultDeps: AppDeps = {
  clock: () => new Date(),
  config: {
    mongoUri: process.env.MONGODB_URI ?? "",
    port: 4000,
    recomputeBatchSize: Number(process.env.RECOMPUTE_BATCH_SIZE ?? "500"),
    jwtSecret: process.env.JWT_SECRET ?? "local-demo-secret-change-me-please-32-chars",
    seedDemoUsers: process.env.SEED_DEMO_USERS === "true",
    demoViewerPassword: process.env.DEMO_VIEWER_PASSWORD ?? "",
    demoOperatorPassword: process.env.DEMO_OPERATOR_PASSWORD ?? "",
    trustProxyHops: Number(process.env.TRUST_PROXY_HOPS ?? "0") || 0,
  },
};

export function createApp(deps: AppDeps = defaultDeps) {
  const app = express();
  app.set("trust proxy", trustProxySetting(deps.config.trustProxyHops));

  app.use(requestId);
  app.use(express.json({ limit: "32kb" }));
  app.use("/api/v1", messageRouter);
  app.use("/api/v1", createAuthRouter(deps.config));
  app.use("/api/v1", requireAuth(deps.config.jwtSecret));
  app.use("/api/v1", createAssetsRouter(deps));
  app.use("/api/v1", createReadingsRouter({ clock: deps.clock }));
  app.use("/api/v1", createRulesRouter(deps));
  app.use("/api/v1", createAuditRouter());
  app.use(errorHandler);

  return app;
}
