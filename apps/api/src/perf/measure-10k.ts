import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { performance } from "node:perf_hooks";
import autocannon from "autocannon";
import { loadEnv } from "../config/env.js";
import { connectDatabase, disconnectDatabase } from "../db/connection.js";
import { initDatabase } from "../db/init.js";
import { evaluate } from "../domain/rules/evaluate.js";
import { loadRules } from "../modules/rules/load-rules.js";
import { refreshAllAssets } from "../modules/recompute/refresh.js";
import { assertLocalMongoUri } from "./assert-local-mongo.js";
import { seedTenThousandAssets } from "./seed-10k.js";

const perfUri =
  "mongodb://127.0.0.1:27017/asset_status_perf?directConnection=true";
const port = 4001;
const apiBase = `http://127.0.0.1:${port}/api/v1`;

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

async function waitForApi(): Promise<void> {
  for (let attempt = 0; attempt < 120; attempt += 1) {
    try {
      const response = await fetch(`${apiBase}/message`);
      if (response.ok) {
        return;
      }
    } catch {
      // The process is still starting.
    }

    await wait(250);
  }

  throw new Error("Performance API did not start");
}

async function login(password: string): Promise<string> {
  const response = await fetch(`${apiBase}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: "viewer@example.com",
      password,
    }),
  });

  if (!response.ok) {
    throw new Error("Performance login failed");
  }

  const body = (await response.json()) as { token?: string };

  if (!body.token) {
    throw new Error("Performance login returned no token");
  }

  return body.token;
}

async function timedGet(path: string, token: string): Promise<number> {
  const started = performance.now();
  const response = await fetch(`${apiBase}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    throw new Error(`GET ${path} failed with HTTP ${response.status}`);
  }

  await response.arrayBuffer();
  return performance.now() - started;
}

assertLocalMongoUri(perfUri);
const config = loadEnv();

await connectDatabase(perfUri);
await initDatabase();
const total = await seedTenThousandAssets(new Date());
const rules = await loadRules();

const evalStarted = performance.now();
for (let index = 0; index < 10000; index += 1) {
  evaluate(
    {
      fuelPct: 8 + (index % 90),
      lastServiceDate: "2026-11-01",
      faultCodes: index % 9 === 0 ? ["P0300"] : [],
    },
    rules,
    new Date("2026-12-25T00:00:00.000Z"),
  );
}
const evaluateMs = performance.now() - evalStarted;

const refreshStarted = performance.now();
await refreshAllAssets(new Date(), config.recomputeBatchSize);
const refreshMs = performance.now() - refreshStarted;
await disconnectDatabase();

const child = spawn(
  "npx",
  ["tsx", "--env-file-if-exists=../../.env", "src/bin/www.ts"],
  {
    cwd: fileURLToPath(new URL("../..", import.meta.url)),
    env: {
      ...process.env,
      MONGODB_URI: perfUri,
      PORT: String(port),
    },
    stdio: "ignore",
  },
);

try {
  const startupStarted = performance.now();
  await waitForApi();
  const startupMs = performance.now() - startupStarted;
  const token = await login(config.demoViewerPassword);
  const listMs = await timedGet("/assets?page=1&pageSize=20", token);
  const listRepeatMs = await timedGet("/assets?page=1&pageSize=20", token);
  const detailMs = await timedGet("/assets/PERF-00001", token);
  const cannon = await autocannon({
    url: `${apiBase}/assets?page=1&pageSize=20`,
    connections: 10,
    duration: 10,
    headers: { Authorization: `Bearer ${token}` },
  });

  console.log(
    JSON.stringify(
      {
        assets: total,
        evaluate10000Ms: Number(evaluateMs.toFixed(2)),
        refreshAllMs: Number(refreshMs.toFixed(2)),
        startupListenMs: Number(startupMs.toFixed(2)),
        listRefreshMs: Number(listMs.toFixed(2)),
        listRepeatMs: Number(listRepeatMs.toFixed(2)),
        detailMs: Number(detailMs.toFixed(2)),
        autocannon: {
          requestsPerSecond: cannon.requests.average,
          p50: cannon.latency.p50,
          p97_5: cannon.latency.p97_5,
          p99: cannon.latency.p99,
          errors: cannon.errors,
          timeouts: cannon.timeouts,
          non2xx: cannon.non2xx,
        },
      },
      null,
      2,
    ),
  );
} finally {
  child.kill("SIGTERM");
}
