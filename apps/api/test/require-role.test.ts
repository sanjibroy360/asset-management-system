import { describe, expect, it } from "vitest";
import { AppError } from "../src/http/errors.js";
import { requireRole } from "../src/http/require-role.js";

function run(role: "VIEWER" | "OPERATOR", required: "VIEWER" | "OPERATOR") {
  const middleware = requireRole(required);
  let nextError: unknown;
  middleware(
    {} as never,
    { locals: { user: { id: "1", email: "a@example.com", role } } } as never,
    (error?: unknown) => {
      nextError = error;
    },
  );
  return nextError;
}

describe("requireRole", () => {
  it("allows the matching role", () => {
    expect(run("OPERATOR", "OPERATOR")).toBeUndefined();
  });

  it("returns 403 for a Viewer on an Operator route", () => {
    const error = run("VIEWER", "OPERATOR");
    expect(error).toBeInstanceOf(AppError);
    expect(error).toMatchObject({ status: 403, code: "FORBIDDEN" });
  });
});
