import { describe, expect, it } from "vitest";
import { pingDatabase } from "../src/db/connection.js";

describe("pingDatabase", () => {
  it("fails when there is no database connection", async () => {
    await expect(pingDatabase()).rejects.toThrow("Database is not connected");
  });
});
