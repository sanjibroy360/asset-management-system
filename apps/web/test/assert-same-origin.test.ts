import { describe, expect, it } from "vitest";
import {
  assertSameOrigin,
  isSameOrigin,
} from "../src/lib/assert-same-origin.js";

const appOrigin = "http://localhost:3000";

describe("assertSameOrigin", () => {
  it("accepts only an exact APP_ORIGIN match", () => {
    expect(isSameOrigin(appOrigin, appOrigin)).toBe(true);
    expect(isSameOrigin(null, appOrigin)).toBe(false);
    expect(isSameOrigin("null", appOrigin)).toBe(false);
    expect(isSameOrigin("http://localhost:3001", appOrigin)).toBe(false);
    expect(() => assertSameOrigin("https://evil.example", appOrigin)).toThrow(
      "ORIGIN_MISMATCH",
    );
  });
});
