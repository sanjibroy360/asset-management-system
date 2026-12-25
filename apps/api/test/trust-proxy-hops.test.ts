import { describe, expect, it } from "vitest";
import { loadEnv } from "../src/config/env.js";

const baseEnv = {
  MONGODB_URI: "mongodb://127.0.0.1:27017/asset_status?directConnection=true",
  JWT_SECRET: "local-demo-secret-change-me-please-32-chars",
};

describe("TRUST_PROXY_HOPS", () => {
  it("defaults to 0", () => {
    expect(loadEnv(baseEnv).trustProxyHops).toBe(0);
  });

  it("accepts a non-negative integer", () => {
    expect(loadEnv({ ...baseEnv, TRUST_PROXY_HOPS: "1" }).trustProxyHops).toBe(1);
  });

  it("rejects a negative or non-integer hop count", () => {
    expect(() => loadEnv({ ...baseEnv, TRUST_PROXY_HOPS: "-1" })).toThrow(
      "TRUST_PROXY_HOPS must be a non-negative integer",
    );
    expect(() => loadEnv({ ...baseEnv, TRUST_PROXY_HOPS: "1.5" })).toThrow(
      "TRUST_PROXY_HOPS must be a non-negative integer",
    );
  });
});
