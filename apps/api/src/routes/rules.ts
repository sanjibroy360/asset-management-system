import { Router } from "express";
import { getRule } from "../modules/rules/get-rule.js";
import { listRules } from "../modules/rules/list-rules.js";

export function createRulesRouter() {
  const router = Router();

  router.get("/rules", async (_request, response) => {
    const result = await listRules();
    response.status(200).json(result);
  });

  router.get("/rules/:id", async (request, response) => {
    const rule = await getRule(request.params.id);
    response.status(200).json(rule);
  });

  return router;
}
