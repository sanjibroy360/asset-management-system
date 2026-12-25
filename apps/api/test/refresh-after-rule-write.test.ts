import { describe, expect, it } from "vitest";
import { AppError } from "../src/http/errors.js";
import { refreshFailedError } from "../src/modules/recompute/refresh-after-rule-write.js";

describe("refreshFailedError", () => {
  it("maps a failed refresh after a rule write to 503", () => {
    const error = refreshFailedError();

    expect(error).toBeInstanceOf(AppError);
    expect(error.status).toBe(503);
    expect(error.code).toBe("REFRESH_FAILED");
    expect(error.message).toBe("Asset statuses could not be refreshed");
  });
});
