import { describe, expect, it } from "vitest";
import { assetListQuerySchema } from "../src/modules/assets/asset-list-query.js";

describe("assetListQuerySchema", () => {
  it("defaults page and page size and accepts a status filter", () => {
    expect(assetListQuerySchema.parse({})).toEqual({
      page: 1,
      pageSize: 20,
    });
    expect(
      assetListQuerySchema.parse({ status: "WARNING", page: "2", pageSize: "10" }),
    ).toEqual({
      page: 2,
      pageSize: 10,
      status: "WARNING",
    });
  });

  it("rejects an unknown status and a page size above 100", () => {
    expect(() => assetListQuerySchema.parse({ status: "BROKEN" })).toThrow();
    expect(() => assetListQuerySchema.parse({ pageSize: 101 })).toThrow();
  });
});
