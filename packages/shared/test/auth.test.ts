import { describe, expect, it } from "vitest";
import { loginSchema } from "../src/index.js";

describe("loginSchema", () => {
  it("normalises email and accepts a password", () => {
    expect(
      loginSchema.parse({
        email: "Viewer@Example.com",
        password: "change-me-viewer",
      }),
    ).toEqual({
      email: "viewer@example.com",
      password: "change-me-viewer",
    });
  });

  it("rejects unknown fields and an empty password", () => {
    expect(() =>
      loginSchema.parse({
        email: "viewer@example.com",
        password: "change-me-viewer",
        role: "VIEWER",
      }),
    ).toThrow();
    expect(() =>
      loginSchema.parse({
        email: "viewer@example.com",
        password: "",
      }),
    ).toThrow();
  });
});
