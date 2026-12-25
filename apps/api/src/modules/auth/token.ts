import jwt from "jsonwebtoken";
import { AppError } from "../../http/errors.js";

export const accessTokenTtlSeconds = 15 * 60;

export type AccessTokenPayload = {
  sub: string;
  email: string;
  role: "VIEWER" | "OPERATOR";
};

export function signAccessToken(
  payload: AccessTokenPayload,
  secret: string,
): string {
  return jwt.sign(
    {
      email: payload.email,
      role: payload.role,
    },
    secret,
    {
      algorithm: "HS256",
      subject: payload.sub,
      expiresIn: accessTokenTtlSeconds,
    },
  );
}

export function readAccessToken(
  token: string,
  secret: string,
): AccessTokenPayload {
  try {
    const decoded = jwt.verify(token, secret, { algorithms: ["HS256"] });

    if (typeof decoded === "string" || decoded.sub === undefined) {
      throw new AppError(401, "UNAUTHORIZED", "Authentication required");
    }

    if (
      typeof decoded.email !== "string" ||
      (decoded.role !== "VIEWER" && decoded.role !== "OPERATOR")
    ) {
      throw new AppError(401, "UNAUTHORIZED", "Authentication required");
    }

    return {
      sub: decoded.sub,
      email: decoded.email,
      role: decoded.role,
    };
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

    if (error instanceof jwt.TokenExpiredError) {
      throw new AppError(401, "TOKEN_EXPIRED", "Access token expired");
    }

    throw new AppError(401, "UNAUTHORIZED", "Authentication required");
  }
}
