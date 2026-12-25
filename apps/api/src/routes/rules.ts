import { Router } from "express";
import { listRules } from "../modules/rules/list-rules.js";

export function createRulesRouter() {
  const router = Router();

  router.get("/rules", async (_request, response) => {
    const result = await listRules();
    response.status(200).json(result);
  });

  return router;
}
