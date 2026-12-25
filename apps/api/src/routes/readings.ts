import { Router } from "express";
import { permittedReadingParams } from "../http/permitted-params.js";
import { getAuthUser } from "../http/require-auth.js";
import { requireRole } from "../http/require-role.js";
import { applyReading } from "../modules/readings/apply-reading.js";

export function createReadingsRouter(options: { clock: () => Date }) {
  const router = Router();
  const operatorOnly = requireRole("OPERATOR");

  router.post("/readings", operatorOnly, async (request, response) => {
    const user = getAuthUser(response);
    const result = await applyReading(
      permittedReadingParams(request.body),
      options.clock(),
      { id: user.id, email: user.email },
      typeof response.locals.requestId === "string"
        ? response.locals.requestId
        : null,
    );
    response.status(200).json(result);
  });

  return router;
}
