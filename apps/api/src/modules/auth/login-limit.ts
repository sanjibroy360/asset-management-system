import type { Request, Response } from "express";
import { rateLimit } from "express-rate-limit";

export const LOGIN_WINDOW_MS = 15 * 60 * 1000;
export const LOGIN_EMAIL_LIMIT = 5;
export const LOGIN_IP_LIMIT = 100;
export const ATTEMPTED_EMAIL_MAX_LENGTH = 254;

export function loginEmailKey(body: unknown): string {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return "";
  }

  const email = "email" in body ? body.email : undefined;
  return typeof email === "string" ? email.trim().toLowerCase() : "";
}

export function loginRequestWasSuccessful(statusCode: number): boolean {
  return statusCode !== 401;
}

export function trustProxySetting(hops: number): false | number {
  return hops > 0 ? hops : false;
}

export function loginIpKey(request: Request): string {
  return request.ip ?? request.socket.remoteAddress ?? "";
}

export function limitAttemptedEmail(email: string): string {
  return email.slice(0, ATTEMPTED_EMAIL_MAX_LENGTH);
}

function sendRateLimited(_request: Request, response: Response): void {
  const requestId =
    typeof response.locals.requestId === "string"
      ? response.locals.requestId
      : crypto.randomUUID();

  console.warn("Login rate limited", { requestId });
  response.status(429).json({
    error: {
      code: "RATE_LIMITED",
      message: "Too many login attempts. Try again later.",
      requestId,
    },
  });
}

const sharedLimitOptions = {
  windowMs: LOGIN_WINDOW_MS,
  skipSuccessfulRequests: true,
  requestWasSuccessful: (_request: Request, response: Response) =>
    loginRequestWasSuccessful(response.statusCode),
  standardHeaders: false,
  legacyHeaders: false,
  handler: sendRateLimited,
} as const;

export function createLoginLimiters() {
  const emailLimiter = rateLimit({
    ...sharedLimitOptions,
    limit: LOGIN_EMAIL_LIMIT,
    keyGenerator: (request) => loginEmailKey(request.body),
    validate: { keyGeneratorIpFallback: false },
  });

  const ipLimiter = rateLimit({
    ...sharedLimitOptions,
    limit: LOGIN_IP_LIMIT,
    keyGenerator: (request) => loginIpKey(request),
    // Hosts such as Render always send X-Forwarded-For. With TRUST_PROXY_HOPS=0
    // Express leaves request.ip as the TCP peer, so the limiter must not treat
    // that header as a misconfiguration or as the client identity.
    validate: { xForwardedForHeader: false, keyGeneratorIpFallback: false },
  });

  return [emailLimiter, ipLimiter] as const;
}
