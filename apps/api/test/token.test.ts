import jwt from "jsonwebtoken";
import { describe, expect, it } from "vitest";
import { AppError } from "../src/http/errors.js";
import {
  readAccessToken,
  signAccessToken,
} from "../src/modules/auth/token.js";

const secret = "local-demo-secret-change-me-please-32-chars";
const payload = {
  sub: "user-1",
  email: "viewer@example.com",
  role: "VIEWER" as const,
};

describe("access tokens", () => {
  it("reads a freshly signed HS256 token", () => {
    const token = signAccessToken(payload, secret);
    expect(readAccessToken(token, secret)).toEqual(payload);
  });

  it("returns TOKEN_EXPIRED for a correctly signed expired token", () => {
    const token = jwt.sign(
      { email: payload.email, role: payload.role },
      secret,
      {
        algorithm: "HS256",
        subject: payload.sub,
        expiresIn: -10,
      },
    );

    try {
      readAccessToken(token, secret);
      throw new Error("expected expiry");
    } catch (error) {
      expect(error).toBeInstanceOf(AppError);
      expect(error).toMatchObject({ status: 401, code: "TOKEN_EXPIRED" });
    }
  });

  it("returns UNAUTHORIZED for a tampered token", () => {
    const token = signAccessToken(payload, secret);
    const tampered = `${token.slice(0, -2)}aa`;

    try {
      readAccessToken(tampered, secret);
      throw new Error("expected tamper failure");
    } catch (error) {
      expect(error).toBeInstanceOf(AppError);
      expect(error).toMatchObject({ status: 401, code: "UNAUTHORIZED" });
    }
  });
});
