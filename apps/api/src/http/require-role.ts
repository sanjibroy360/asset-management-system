import type { NextFunction, Request, Response } from "express";
import { AppError } from "./errors.js";
import { getAuthUser, type AuthUser } from "./require-auth.js";

export function requireRole(role: AuthUser["role"]) {
  return (_request: Request, response: Response, next: NextFunction): void => {
    try {
      const user = getAuthUser(response);

      if (user.role !== role) {
        next(new AppError(403, "FORBIDDEN", "You do not have permission to do that"));
        return;
      }

      next();
    } catch (error) {
      next(error);
    }
  };
}
