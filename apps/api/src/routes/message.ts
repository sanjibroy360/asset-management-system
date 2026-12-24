import { Router } from "express";

export const messageRouter = Router();

messageRouter.get("/message", (_request, response) => {
  response.status(200).json({
    message: "Asset Status Service API is running",
  });
});
