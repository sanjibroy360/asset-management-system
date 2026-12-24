import express from "express";
import { messageRouter } from "./routes/message.js";

export function createApp() {
  const app = express();

  app.use("/api/v1", messageRouter);

  return app;
}
