const defaultApiBaseUrl = "http://localhost:4000";

export function getApiBaseUrl(): string {
  return process.env.API_BASE_URL ?? defaultApiBaseUrl;
}

export type AssetReason = {
  ruleId: string;
  severity: string;
  message: string;
};

export type Asset = {
  id: string;
  type: string;
  location: { lat: number; lng: number };
  fuelPct: number;
  lastServiceDate: string;
  faultCodes: string[];
  status: string;
  statusReasons: AssetReason[];
  version: number;
};

export type AssetListResponse = {
  items: Asset[];
  page: number;
  pageSize: number;
  total: number;
};

export type AssetSummaryResponse = {
  total: number;
  counts: {
    OK: number;
    WARNING: number;
    CRITICAL: number;
  };
};

export type AuditItem = {
  id: string;
  at: string;
  actorEmail: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
};

export class ApiRequestError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
  }
}

async function authHeaders(): Promise<HeadersInit> {
  const { readAccessToken } = await import("./session");
  const token = await readAccessToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    throw new ApiRequestError("The API response was not valid JSON.", response.status);
  }
}

function isAsset(value: unknown): value is Asset {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const asset = value as Partial<Asset>;
  return (
    typeof asset.id === "string" &&
    typeof asset.type === "string" &&
    typeof asset.fuelPct === "number" &&
    typeof asset.lastServiceDate === "string" &&
    typeof asset.status === "string" &&
    Array.isArray(asset.faultCodes) &&
    Array.isArray(asset.statusReasons) &&
    typeof asset.version === "number" &&
    typeof asset.location === "object" &&
    asset.location !== null &&
    typeof asset.location.lat === "number" &&
    typeof asset.location.lng === "number"
  );
}

export async function fetchAsset(id: string): Promise<Asset | null> {
  let response: Response;

  try {
    response = await fetch(
      `${getApiBaseUrl()}/api/v1/assets/${encodeURIComponent(id)}`,
      { cache: "no-store", headers: await authHeaders() },
    );
  } catch {
    throw new ApiRequestError(
      "Could not reach the API. Start the API and reload.",
    );
  }

  if (response.status === 404) {
    return null;
  }

  if (!response.ok) {
    throw new ApiRequestError(
      `The API returned HTTP ${response.status}. Start the API and try again.`,
      response.status,
    );
  }

  const body = await readJson(response);

  if (!isAsset(body)) {
    throw new ApiRequestError("The API asset response was incomplete.");
  }

  return body;
}

export async function fetchAssetSummary(): Promise<AssetSummaryResponse> {
  let response: Response;

  try {
    response = await fetch(`${getApiBaseUrl()}/api/v1/assets/summary`, {
      cache: "no-store",
      headers: await authHeaders(),
    });
  } catch {
    throw new ApiRequestError(
      "Could not reach the API. Start the API and reload.",
    );
  }

  if (!response.ok) {
    throw new ApiRequestError(
      `The API returned HTTP ${response.status}. Start the API and try again.`,
      response.status,
    );
  }

  const body = (await readJson(response)) as Partial<AssetSummaryResponse>;

  if (
    typeof body.total !== "number" ||
    typeof body.counts !== "object" ||
    body.counts === null ||
    typeof body.counts.OK !== "number" ||
    typeof body.counts.WARNING !== "number" ||
    typeof body.counts.CRITICAL !== "number"
  ) {
    throw new ApiRequestError("The API asset summary response was incomplete.");
  }

  return {
    total: body.total,
    counts: body.counts,
  };
}

export async function fetchAssetList(
  page: number,
  pageSize: number,
  status?: string,
): Promise<AssetListResponse> {
  let response: Response;
  const params = new URLSearchParams({
    page: String(page),
    pageSize: String(pageSize),
  });

  if (status) {
    params.set("status", status);
  }

  try {
    response = await fetch(
      `${getApiBaseUrl()}/api/v1/assets?${params.toString()}`,
      { cache: "no-store", headers: await authHeaders() },
    );
  } catch {
    throw new ApiRequestError(
      "Could not reach the API. Start the API and reload.",
    );
  }

  if (!response.ok) {
    throw new ApiRequestError(
      `The API returned HTTP ${response.status}. Start the API and try again.`,
      response.status,
    );
  }

  const body = (await readJson(response)) as Partial<AssetListResponse>;

  if (
    !Array.isArray(body.items) ||
    typeof body.page !== "number" ||
    typeof body.pageSize !== "number" ||
    typeof body.total !== "number"
  ) {
    throw new ApiRequestError("The API asset list response was incomplete.");
  }

  return {
    items: body.items,
    page: body.page,
    pageSize: body.pageSize,
    total: body.total,
  };
}

function isAuditItem(value: unknown): value is AuditItem {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const item = value as Partial<AuditItem>;
  return (
    typeof item.id === "string" &&
    typeof item.at === "string" &&
    (typeof item.actorEmail === "string" || item.actorEmail === null) &&
    typeof item.action === "string" &&
    typeof item.entityType === "string" &&
    (typeof item.entityId === "string" || item.entityId === null)
  );
}

export async function fetchAudit(): Promise<AuditItem[]> {
  let response: Response;

  try {
    response = await fetch(`${getApiBaseUrl()}/api/v1/audit`, {
      cache: "no-store",
      headers: await authHeaders(),
    });
  } catch {
    throw new ApiRequestError(
      "Could not reach the API. Start the API and reload.",
    );
  }

  if (!response.ok) {
    throw new ApiRequestError(
      `The API returned HTTP ${response.status}. Start the API and try again.`,
      response.status,
    );
  }

  const body = (await readJson(response)) as { items?: unknown };

  if (!Array.isArray(body.items) || !body.items.every(isAuditItem)) {
    throw new ApiRequestError("The API audit response was incomplete.");
  }

  return body.items;
}
