import { describe, expect, it } from "vitest";
import {
  hashPassword,
  verifyPassword,
} from "../src/modules/auth/password.js";

describe("password hashing", () => {
  it("verifies the original password and rejects a different one", async () => {
    const hash = await hashPassword("change-me-viewer");

    expect(hash.startsWith("$2")).toBe(true);
    expect(await verifyPassword("change-me-viewer", hash)).toBe(true);
    expect(await verifyPassword("wrong-password", hash)).toBe(false);
  });
});
