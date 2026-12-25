import { Router } from "express";
import type { AppConfig } from "../config/env.js";
import { getAuthUser, requireAuth } from "../http/require-auth.js";
import { login } from "../modules/auth/login.js";

export function createAuthRouter(config: AppConfig) {
  const router = Router();
  const authenticate = requireAuth(config.jwtSecret);

  router.post("/auth/login", async (request, response) => {
    const result = await login(request.body, config.jwtSecret);
    response.status(200).json(result);
  });

  router.get("/auth/me", authenticate, (_request, response) => {
    response.status(200).json(getAuthUser(response));
  });

  router.post("/auth/logout", authenticate, (_request, response) => {
    response.status(204).send();
  });

  return router;
}
