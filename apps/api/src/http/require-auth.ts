import type { NextFunction, Request, Response } from "express";
import { AppError } from "./errors.js";
import {
  readAccessToken,
  type AccessTokenPayload,
} from "../modules/auth/token.js";

export type AuthUser = {
  id: string;
  email: string;
  role: AccessTokenPayload["role"];
};

export function requireAuth(secret: string) {
  return (request: Request, response: Response, next: NextFunction): void => {
    const header = request.header("authorization");

    if (!header?.startsWith("Bearer ")) {
      next(new AppError(401, "UNAUTHORIZED", "Authentication required"));
      return;
    }

    try {
      const payload = readAccessToken(header.slice("Bearer ".length), secret);
      response.locals.user = {
        id: payload.sub,
        email: payload.email,
        role: payload.role,
      } satisfies AuthUser;
      next();
    } catch (error) {
      next(error);
    }
  };
}

export function getAuthUser(response: Response): AuthUser {
  const user = response.locals.user as AuthUser | undefined;

  if (!user) {
    throw new AppError(401, "UNAUTHORIZED", "Authentication required");
  }

  return user;
}
