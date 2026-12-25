import { describe, expect, it } from "vitest";
import { assertLocalMongoUri } from "../src/perf/assert-local-mongo.js";

describe("assertLocalMongoUri", () => {
  it("allows a local MongoDB URI", () => {
    expect(() =>
      assertLocalMongoUri(
        "mongodb://127.0.0.1:27017/asset_status_perf?directConnection=true",
        "development",
      ),
    ).not.toThrow();
  });

  it("refuses production and hosted MongoDB URIs", () => {
    expect(() =>
      assertLocalMongoUri(
        "mongodb://127.0.0.1:27017/asset_status_perf?directConnection=true",
        "production",
      ),
    ).toThrow(/production/);
    expect(() =>
      assertLocalMongoUri(
        "mongodb+srv://example.mongodb.net/asset_status",
        "development",
      ),
    ).toThrow(/hosted/);
  });
});
