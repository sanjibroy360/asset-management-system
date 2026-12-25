import { describe, expect, it } from "vitest";
import { rulePatchSchema } from "../src/index.js";

describe("rulePatchSchema", () => {
  it("accepts a versioned partial update", () => {
    expect(
      rulePatchSchema.parse({
        version: 1,
        name: "Low fuel edited",
        enabled: false,
      }),
    ).toEqual({
      version: 1,
      name: "Low fuel edited",
      enabled: false,
    });
  });

  it("rejects a missing version", () => {
    expect(() => rulePatchSchema.parse({ name: "Low fuel edited" })).toThrow();
  });

  it("rejects id, isDefault and unknown fields", () => {
    expect(() =>
      rulePatchSchema.parse({ version: 1, id: "low-fuel" }),
    ).toThrow();
    expect(() =>
      rulePatchSchema.parse({ version: 1, isDefault: true }),
    ).toThrow();
    expect(() =>
      rulePatchSchema.parse({ version: 1, extra: true }),
    ).toThrow();
  });
});
