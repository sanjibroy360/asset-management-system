import { describe, expect, it } from "vitest";
import { readingSchema } from "../src/index.js";

const validReading = {
  assetId: "AST-001",
  observedAt: "2026-12-25T12:00:00.000Z",
  source: "device-a",
  fuelPct: 8,
} as const;

describe("readingSchema", () => {
  it("accepts a reading with asset, timestamp, source and one changed value", () => {
    expect(readingSchema.parse(validReading).fuelPct).toBe(8);
  });

  it("rejects a missing asset id, an invalid timestamp and no changed values", () => {
    expect(() =>
      readingSchema.parse({ ...validReading, assetId: "" }),
    ).toThrow();
    expect(() =>
      readingSchema.parse({ ...validReading, observedAt: "yesterday" }),
    ).toThrow();
    expect(() =>
      readingSchema.parse({
        assetId: "AST-001",
        observedAt: validReading.observedAt,
        source: "device-a",
      }),
    ).toThrow();
  });
});
