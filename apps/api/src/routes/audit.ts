import { Router } from "express";
import { requireRole } from "../http/require-role.js";
import { listAudit } from "../modules/audit/list-audit.js";

export function createAuditRouter() {
  const router = Router();

  router.get("/audit", requireRole("OPERATOR"), async (_request, response) => {
    const result = await listAudit();
    response.status(200).json(result);
  });

  return router;
}
