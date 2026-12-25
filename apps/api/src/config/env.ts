export type AppConfig = {
  mongoUri: string;
  port: number;
  recomputeBatchSize: number;
  jwtSecret: string;
  seedDemoUsers: boolean;
  demoViewerPassword: string;
  demoOperatorPassword: string;
  trustProxyHops: number;
};

function readPositiveInteger(value: string | undefined, fallback: number, name: string): number {
  if (value === undefined || value === "") {
    return fallback;
  }

  const parsed = Number(value);

  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new Error(`${name} must be a positive integer`);
  }

  return parsed;
}

function readNonNegativeInteger(
  value: string | undefined,
  fallback: number,
  name: string,
): number {
  if (value === undefined || value === "") {
    return fallback;
  }

  const parsed = Number(value);

  if (!Number.isInteger(parsed) || parsed < 0) {
    throw new Error(`${name} must be a non-negative integer`);
  }

  return parsed;
}

function readRequired(value: string | undefined, name: string): string {
  if (!value) {
    throw new Error(`${name} is required`);
  }

  return value;
}

export function loadEnv(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const mongoUri = readRequired(env.MONGODB_URI, "MONGODB_URI");
  const jwtSecret = readRequired(env.JWT_SECRET, "JWT_SECRET");

  if (jwtSecret.length < 32) {
    throw new Error("JWT_SECRET must be at least 32 characters");
  }

  const seedDemoUsers = env.SEED_DEMO_USERS === "true";
  const demoViewerPassword = env.DEMO_VIEWER_PASSWORD ?? "";
  const demoOperatorPassword = env.DEMO_OPERATOR_PASSWORD ?? "";

  if (seedDemoUsers && (!demoViewerPassword || !demoOperatorPassword)) {
    throw new Error(
      "DEMO_VIEWER_PASSWORD and DEMO_OPERATOR_PASSWORD are required when SEED_DEMO_USERS=true",
    );
  }

  return {
    mongoUri,
    port: readPositiveInteger(env.PORT, 4000, "PORT"),
    recomputeBatchSize: readPositiveInteger(
      env.RECOMPUTE_BATCH_SIZE,
      500,
      "RECOMPUTE_BATCH_SIZE",
    ),
    jwtSecret,
    seedDemoUsers,
    demoViewerPassword,
    demoOperatorPassword,
    trustProxyHops: readNonNegativeInteger(
      env.TRUST_PROXY_HOPS,
      0,
      "TRUST_PROXY_HOPS",
    ),
  };
}
