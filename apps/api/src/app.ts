import express from "express";
import { errorHandler, requestId } from "./http/errors.js";
import { messageRouter } from "./routes/message.js";

export function createApp() {
  const app = express();

  app.use(requestId);
  app.use(express.json({ limit: "32kb" }));
  app.use("/api/v1", messageRouter);
  app.use(errorHandler);

  return app;
}
