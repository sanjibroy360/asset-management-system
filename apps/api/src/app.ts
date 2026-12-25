import express from "express";
import type { AppConfig } from "./config/env.js";
import { errorHandler, requestId } from "./http/errors.js";
import { createAssetsRouter } from "./routes/assets.js";
import { messageRouter } from "./routes/message.js";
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
  },
};

export function createApp(deps: AppDeps = defaultDeps) {
  const app = express();

  app.use(requestId);
  app.use(express.json({ limit: "32kb" }));
  app.use("/api/v1", messageRouter);
  app.use("/api/v1", createAssetsRouter(deps));
  app.use("/api/v1", createRulesRouter(deps));
  app.use(errorHandler);

  return app;
}
