import { createApp } from "../app.js";
import { loadEnv } from "../config/env.js";
import { connectDatabase, disconnectDatabase } from "../db/connection.js";
import { initDatabase } from "../db/init.js";
import { loadRules } from "../modules/rules/load-rules.js";
import { refreshAllAssets } from "../modules/recompute/refresh.js";

const config = loadEnv();

await connectDatabase(config.mongoUri);
await initDatabase();
await loadRules();

try {
  await refreshAllAssets(new Date(), config.recomputeBatchSize);
} catch (error) {
  console.error("Startup status refresh failed", error);
}

const app = createApp({
  clock: () => new Date(),
  config,
});

const server = app.listen(config.port, () => {
  console.log(`API listening on http://localhost:${config.port}`);
});

async function shutdown(): Promise<void> {
  server.close();
  await disconnectDatabase();
}

process.on("SIGINT", () => {
  void shutdown();
});
process.on("SIGTERM", () => {
  void shutdown();
});
