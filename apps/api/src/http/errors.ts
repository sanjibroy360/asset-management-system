import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import mongoose from "mongoose";

export class AppError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly fields?: Record<string, string>,
  ) {
    super(message);
  }
}

export function requestId(
  request: Request,
  response: Response,
  next: NextFunction,
): void {
  const id = crypto.randomUUID();
  response.locals.requestId = id;
  response.setHeader("X-Request-Id", id);
  next();
}

function bodyParserError(
  error: unknown,
): { status: 400 | 413; code: string; message: string } | undefined {
  if (typeof error !== "object" || error === null || !("type" in error)) {
    return undefined;
  }

  if (error.type === "entity.parse.failed") {
    return {
      status: 400,
      code: "VALIDATION_ERROR",
      message: "Request body is not valid JSON",
    };
  }

  if (error.type === "entity.too.large") {
    return {
      status: 413,
      code: "PAYLOAD_TOO_LARGE",
      message: "Request body is too large",
    };
  }

  return undefined;
}

export function errorHandler(
  error: unknown,
  _request: Request,
  response: Response,
  next: NextFunction,
): void {
  if (response.headersSent) {
    next(error);
    return;
  }

  const requestIdValue =
    typeof response.locals.requestId === "string"
      ? response.locals.requestId
      : crypto.randomUUID();

  if (error instanceof AppError) {
    response.status(error.status).json({
      error: {
        code: error.code,
        message: error.message,
        fields: error.fields,
        requestId: requestIdValue,
      },
    });
    return;
  }

  if (error instanceof ZodError) {
    response.status(400).json({
      error: {
        code: "VALIDATION_ERROR",
        message: "Request validation failed",
        requestId: requestIdValue,
      },
    });
    return;
  }

  if (
    error instanceof mongoose.Error.ValidationError ||
    error instanceof mongoose.Error.CastError
  ) {
    response.status(400).json({
      error: {
        code: "VALIDATION_ERROR",
        message: "Request validation failed",
        requestId: requestIdValue,
      },
    });
    return;
  }

  const parserError = bodyParserError(error);
  if (parserError) {
    response.status(parserError.status).json({
      error: {
        code: parserError.code,
        message: parserError.message,
        requestId: requestIdValue,
      },
    });
    return;
  }

  console.error(error);
  response.status(500).json({
    error: {
      code: "INTERNAL_ERROR",
      message: "Unexpected server error",
      requestId: requestIdValue,
    },
  });
}
