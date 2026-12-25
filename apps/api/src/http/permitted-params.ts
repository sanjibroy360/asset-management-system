import { AppError } from "./errors.js";

function validationError(message: string): AppError {
  return new AppError(400, "VALIDATION_ERROR", message);
}

export function requireObject(value: unknown): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw validationError("Request body must be an object");
  }

  return value as Record<string, unknown>;
}

export function permit(
  source: unknown,
  keys: readonly string[],
): Record<string, unknown> {
  const record = requireObject(source);
  const permitted: Record<string, unknown> = {};

  for (const key of keys) {
    if (Object.prototype.hasOwnProperty.call(record, key)) {
      permitted[key] = record[key];
    }
  }

  return permitted;
}

export function requireKeys(
  record: Record<string, unknown>,
  keys: readonly string[],
): Record<string, unknown> {
  for (const key of keys) {
    if (
      !Object.prototype.hasOwnProperty.call(record, key) ||
      record[key] === undefined
    ) {
      throw validationError(`Missing required parameter: ${key}`);
    }
  }

  return record;
}

export function requireNestedObject(
  record: Record<string, unknown>,
  key: string,
): Record<string, unknown> {
  if (!Object.prototype.hasOwnProperty.call(record, key)) {
    throw validationError(`Missing required parameter: ${key}`);
  }

  return requireObject(record[key]);
}

function permitLocation(value: unknown): Record<string, unknown> {
  return permit(value, ["lat", "lng"]);
}

function permitOptionalLocation(
  record: Record<string, unknown>,
): Record<string, unknown> {
  if (!Object.prototype.hasOwnProperty.call(record, "location")) {
    return record;
  }

  return {
    ...record,
    location: permitLocation(record.location),
  };
}

export function permittedLoginParams(body: unknown): Record<string, unknown> {
  return requireKeys(permit(body, ["email", "password"]), ["email", "password"]);
}

export function permittedAssetListQuery(
  query: unknown,
): Record<string, unknown> {
  if (typeof query !== "object" || query === null || Array.isArray(query)) {
    return {};
  }

  return permit(query, ["page", "pageSize", "status"]);
}

export function permittedAssetCreateParams(
  body: unknown,
): Record<string, unknown> {
  const permitted = requireKeys(
    permit(body, [
      "id",
      "type",
      "location",
      "fuelPct",
      "lastServiceDate",
      "faultCodes",
    ]),
    ["id", "type", "location", "fuelPct", "lastServiceDate"],
  );

  return {
    ...permitted,
    location: permitLocation(requireNestedObject(permitted, "location")),
  };
}

export function permittedAssetPatchParams(
  body: unknown,
): Record<string, unknown> {
  const permitted = requireKeys(
    permit(body, [
      "version",
      "type",
      "location",
      "fuelPct",
      "lastServiceDate",
      "faultCodes",
    ]),
    ["version"],
  );

  return permitOptionalLocation(permitted);
}

export function permittedReadingParams(body: unknown): Record<string, unknown> {
  const permitted = requireKeys(
    permit(body, [
      "assetId",
      "observedAt",
      "source",
      "type",
      "location",
      "fuelPct",
      "lastServiceDate",
      "faultCodes",
    ]),
    ["assetId", "observedAt", "source"],
  );

  return permitOptionalLocation(permitted);
}

const ruleFields = [
  "id",
  "name",
  "description",
  "severity",
  "enabled",
  "field",
  "operator",
  "value",
] as const;

export function permittedRuleCreateParams(
  body: unknown,
): Record<string, unknown> {
  return requireKeys(permit(body, ruleFields), [
    "id",
    "name",
    "severity",
    "enabled",
    "field",
    "operator",
  ]);
}

export function permittedRulePatchParams(
  body: unknown,
): Record<string, unknown> {
  return requireKeys(
    permit(body, [
      "version",
      "name",
      "description",
      "field",
      "operator",
      "value",
      "severity",
      "enabled",
    ]),
    ["version"],
  );
}

export function permittedRuleDeleteParams(
  body: unknown,
): Record<string, unknown> {
  return requireKeys(permit(body, ["version"]), ["version"]);
}
