import { describe, expect, it } from "vitest";
import { AppError } from "../src/http/errors.js";
import {
  permittedAssetCreateParams,
  permittedAssetListQuery,
  permittedAssetPatchParams,
  permittedLoginParams,
  permittedReadingParams,
  permittedRuleCreateParams,
  permittedRuleDeleteParams,
  permittedRulePatchParams,
} from "../src/http/permitted-params.js";

describe("permitted request parameters", () => {
  it("requires a login object and keeps only email and password", () => {
    expect(
      permittedLoginParams({
        email: "viewer@example.com",
        password: "secret",
        role: "OPERATOR",
      }),
    ).toEqual({
      email: "viewer@example.com",
      password: "secret",
    });
  });

  it("rejects a missing or malformed login body", () => {
    expect(() => permittedLoginParams(undefined)).toThrow(AppError);
    expect(() => permittedLoginParams(["email"])).toThrow(AppError);
    expect(() => permittedLoginParams({ email: "viewer@example.com" })).toThrow(
      AppError,
    );
  });

  it("permits nested location fields on asset create and drops extras", () => {
    expect(
      permittedAssetCreateParams({
        id: "AST-900",
        type: "vehicle",
        location: { lat: 12.9, lng: 77.6, altitude: 100 },
        fuelPct: 40,
        lastServiceDate: "2026-01-01",
        faultCodes: [],
        status: "OK",
        observedAt: "2026-01-01T00:00:00.000Z",
      }),
    ).toEqual({
      id: "AST-900",
      type: "vehicle",
      location: { lat: 12.9, lng: 77.6 },
      fuelPct: 40,
      lastServiceDate: "2026-01-01",
      faultCodes: [],
    });
  });

  it("requires location on create and permits a partial patch", () => {
    expect(() =>
      permittedAssetCreateParams({
        id: "AST-900",
        type: "vehicle",
        fuelPct: 40,
        lastServiceDate: "2026-01-01",
      }),
    ).toThrow(AppError);

    expect(
      permittedAssetPatchParams({
        version: 2,
        fuelPct: 18,
        status: "CRITICAL",
        location: { lat: 1, lng: 2, extra: true },
      }),
    ).toEqual({
      version: 2,
      fuelPct: 18,
      location: { lat: 1, lng: 2 },
    });
  });

  it("permits only list query keys", () => {
    expect(
      permittedAssetListQuery({
        page: "2",
        pageSize: "20",
        status: "WARNING",
        type: "vehicle",
      }),
    ).toEqual({
      page: "2",
      pageSize: "20",
      status: "WARNING",
    });
  });

  it("permits reading, rule create, patch and delete fields", () => {
    expect(
      permittedReadingParams({
        assetId: "AST-001",
        observedAt: "2026-12-25T00:00:00.000Z",
        source: "operator",
        fuelPct: 12,
        version: 9,
      }),
    ).toEqual({
      assetId: "AST-001",
      observedAt: "2026-12-25T00:00:00.000Z",
      source: "operator",
      fuelPct: 12,
    });

    expect(
      permittedRuleCreateParams({
        id: "low-fuel",
        name: "Low fuel",
        severity: "WARNING",
        enabled: true,
        field: "fuelPct",
        operator: "lt",
        value: 25,
        extra: true,
      }),
    ).toEqual({
      id: "low-fuel",
      name: "Low fuel",
      severity: "WARNING",
      enabled: true,
      field: "fuelPct",
      operator: "lt",
      value: 25,
    });

    expect(
      permittedRulePatchParams({ version: 1, enabled: false, id: "nope" }),
    ).toEqual({ version: 1, enabled: false });

    expect(permittedRuleDeleteParams({ version: 3, force: true })).toEqual({
      version: 3,
    });
  });
});
