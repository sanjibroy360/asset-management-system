import type { Request } from "express";
import { describe, expect, it } from "vitest";
import {
  LOGIN_EMAIL_LIMIT,
  LOGIN_IP_LIMIT,
  LOGIN_WINDOW_MS,
  limitAttemptedEmail,
  loginEmailKey,
  loginIpKey,
  loginRequestWasSuccessful,
  trustProxySetting,
} from "../src/modules/auth/login-limit.js";

describe("login limit helpers", () => {
  it("uses a 15-minute window with 5 email failures and 100 IP failures", () => {
    expect(LOGIN_WINDOW_MS).toBe(15 * 60 * 1000);
    expect(LOGIN_EMAIL_LIMIT).toBe(5);
    expect(LOGIN_IP_LIMIT).toBe(100);
  });

  it("keys the email limiter by the normalised email only", () => {
    expect(loginEmailKey({ email: " Viewer@Example.com ", password: "x" })).toBe(
      "viewer@example.com",
    );
    expect(loginEmailKey({ email: "VIEWER@EXAMPLE.COM" })).toBe(
      "viewer@example.com",
    );
    expect(loginEmailKey({ password: "x" })).toBe("");
    expect(loginEmailKey(null)).toBe("");
  });

  it("counts only HTTP 401 responses as failed logins", () => {
    expect(loginRequestWasSuccessful(401)).toBe(false);
    expect(loginRequestWasSuccessful(200)).toBe(true);
    expect(loginRequestWasSuccessful(400)).toBe(true);
    expect(loginRequestWasSuccessful(429)).toBe(true);
    expect(loginRequestWasSuccessful(500)).toBe(true);
  });

  it("never enables trust proxy as true", () => {
    expect(trustProxySetting(0)).toBe(false);
    expect(trustProxySetting(1)).toBe(1);
    expect(trustProxySetting(2)).toBe(2);
  });

  it("keys the IP limiter by the connection address and ignores forwarded headers", () => {
    const request = {
      ip: "10.0.0.8",
      socket: { remoteAddress: "10.0.0.8" },
      headers: {
        "x-forwarded-for": "203.0.113.10, 198.51.100.20",
        forwarded: "for=203.0.113.10",
      },
    } as unknown as Request;

    expect(loginIpKey(request)).toBe("10.0.0.8");
    expect(
      loginIpKey({
        socket: { remoteAddress: "10.0.0.9" },
        headers: { "x-forwarded-for": "203.0.113.10" },
      } as unknown as Request),
    ).toBe("10.0.0.9");
  });

  it("length-limits attempted emails stored on failed login audits", () => {
    expect(limitAttemptedEmail("viewer@example.com")).toBe("viewer@example.com");
    expect(limitAttemptedEmail("a".repeat(300))).toHaveLength(254);
  });
});
