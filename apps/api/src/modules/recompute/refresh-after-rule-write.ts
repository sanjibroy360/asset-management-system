import { AppError } from "../../http/errors.js";
import { refreshAllAssets } from "./refresh.js";

export function refreshFailedError(): AppError {
  return new AppError(
    503,
    "REFRESH_FAILED",
    "Asset statuses could not be refreshed",
  );
}

export async function refreshAfterRuleWrite(
  now: Date,
  batchSize: number,
): Promise<void> {
  try {
    await refreshAllAssets(now, batchSize);
  } catch {
    throw refreshFailedError();
  }
}
