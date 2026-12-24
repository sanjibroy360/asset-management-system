import { describe, expect, it } from "vitest";
import { evaluationAssetSchema } from "../src/index.js";

const healthyAsset = {
  fuelPct: 80,
  lastServiceDate: "2026-11-01",
  faultCodes: [],
} as const;

describe("evaluationAssetSchema", () => {
  it("accepts the fields evaluate needs", () => {
    expect(evaluationAssetSchema.parse(healthyAsset)).toEqual(healthyAsset);
  });

  it("accepts fuel boundary values 0 and 100", () => {
    expect(
      evaluationAssetSchema.parse({ ...healthyAsset, fuelPct: 0 }).fuelPct,
    ).toBe(0);
    expect(
      evaluationAssetSchema.parse({ ...healthyAsset, fuelPct: 100 }).fuelPct,
    ).toBe(100);
  });

  it("rejects fuel outside 0 to 100", () => {
    expect(() =>
      evaluationAssetSchema.parse({ ...healthyAsset, fuelPct: -0.1 }),
    ).toThrow();
    expect(() =>
      evaluationAssetSchema.parse({ ...healthyAsset, fuelPct: 100.1 }),
    ).toThrow();
  });

  it("rejects a last service date that is not a UTC calendar date", () => {
    expect(() =>
      evaluationAssetSchema.parse({
        ...healthyAsset,
        lastServiceDate: "01-11-2026",
      }),
    ).toThrow();
  });

  it("rejects a missing faultCodes list", () => {
    const withoutFaultCodes = {
      fuelPct: healthyAsset.fuelPct,
      lastServiceDate: healthyAsset.lastServiceDate,
    };

    expect(() => evaluationAssetSchema.parse(withoutFaultCodes)).toThrow();
  });

  it("rejects an empty fault code", () => {
    expect(() =>
      evaluationAssetSchema.parse({
        ...healthyAsset,
        faultCodes: [""],
      }),
    ).toThrow();
  });

  it("rejects a whitespace-only fault code", () => {
    expect(() =>
      evaluationAssetSchema.parse({
        ...healthyAsset,
        faultCodes: ["   "],
      }),
    ).toThrow();
  });

  it("trims each fault code and keeps the non-empty result", () => {
    expect(
      evaluationAssetSchema.parse({
        ...healthyAsset,
        faultCodes: ["  P0300  "],
      }).faultCodes,
    ).toEqual(["P0300"]);
  });
});
