import { Router } from "express";
import type { AppConfig } from "../config/env.js";
import { permittedLoginParams } from "../http/permitted-params.js";
import { getAuthUser, requireAuth } from "../http/require-auth.js";
import { writeAudit } from "../modules/audit/write-audit.js";
import {
  loginFailedAudit,
  loginSucceededAudit,
  logoutAudit,
} from "../modules/auth/auth-audit.js";
import { login, LoginFailed } from "../modules/auth/login.js";
import { createLoginLimiters } from "../modules/auth/login-limit.js";

function readRequestId(response: { locals: { requestId?: unknown } }): string | null {
  return typeof response.locals.requestId === "string"
    ? response.locals.requestId
    : null;
}

export function createAuthRouter(config: AppConfig) {
  const router = Router();
  const authenticate = requireAuth(config.jwtSecret);
  const [emailLimiter, ipLimiter] = createLoginLimiters();

  router.post(
    "/auth/login",
    emailLimiter,
    ipLimiter,
    async (request, response) => {
      const requestId = readRequestId(response);

      try {
        const result = await login(
          permittedLoginParams(request.body),
          config.jwtSecret,
        );
        await writeAudit(loginSucceededAudit(result.user, requestId));
        response.status(200).json(result);
      } catch (error) {
        if (error instanceof LoginFailed) {
          await writeAudit(
            loginFailedAudit({
              attemptedEmail: error.attemptedEmail,
              actorId: error.actorId,
              actorEmail: error.actorEmail,
              requestId,
            }),
          );
        }

        throw error;
      }
    },
  );

  router.get("/auth/me", authenticate, (_request, response) => {
    response.status(200).json(getAuthUser(response));
  });

  router.post("/auth/logout", authenticate, async (_request, response) => {
    const user = getAuthUser(response);
    await writeAudit(logoutAudit(user, readRequestId(response)));
    response.status(204).send();
  });

  return router;
}
