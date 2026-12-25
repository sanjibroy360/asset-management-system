import { describe, expect, it } from "vitest";
import {
  assetCreateSchema,
  assetPatchSchema,
  evaluationAssetSchema,
} from "../src/index.js";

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

describe("assetCreateSchema", () => {
  const validCreate = {
    id: "AST-051",
    type: "vehicle",
    location: { lat: 12.9, lng: 77.5 },
    fuelPct: 18,
    lastServiceDate: "2026-11-20",
    faultCodes: [],
  } as const;

  it("accepts a complete create payload", () => {
    expect(assetCreateSchema.parse(validCreate)).toEqual(validCreate);
  });

  it("rejects unknown fields and an empty id", () => {
    expect(() =>
      assetCreateSchema.parse({ ...validCreate, observedAt: "2026-12-25" }),
    ).toThrow();
    expect(() => assetCreateSchema.parse({ ...validCreate, id: "" })).toThrow();
  });
});

describe("assetPatchSchema", () => {
  it("requires a version and at least one changed field", () => {
    expect(assetPatchSchema.parse({ version: 1, fuelPct: 12 }).fuelPct).toBe(12);
    expect(() => assetPatchSchema.parse({ version: 1 })).toThrow();
    expect(() =>
      assetPatchSchema.parse({ version: 1, observedAt: "2026-12-25" }),
    ).toThrow();
  });
});


