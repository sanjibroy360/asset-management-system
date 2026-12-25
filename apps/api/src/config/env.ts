export type AppConfig = {
  mongoUri: string;
  port: number;
  recomputeBatchSize: number;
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

export function loadEnv(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const mongoUri = env.MONGODB_URI;

  if (!mongoUri) {
    throw new Error("MONGODB_URI is required");
  }

  return {
    mongoUri,
    port: readPositiveInteger(env.PORT, 4000, "PORT"),
    recomputeBatchSize: readPositiveInteger(
      env.RECOMPUTE_BATCH_SIZE,
      500,
      "RECOMPUTE_BATCH_SIZE",
    ),
  };
}
