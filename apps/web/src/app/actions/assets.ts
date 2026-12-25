"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getApiBaseUrl } from "../../lib/api";
import { assertSameOrigin } from "../../lib/assert-same-origin";
import {
  fetchSessionUser,
  getAppOrigin,
  readAccessToken,
} from "../../lib/session";

export async function createAssetAction(formData: FormData): Promise<void> {
  const headerStore = await headers();

  try {
    assertSameOrigin(headerStore.get("origin"), getAppOrigin());
  } catch {
    redirect("/assets/new?error=This%20request%20was%20rejected.");
  }

  const user = await fetchSessionUser();
  const token = await readAccessToken();

  if (!user || !token || user.role !== "OPERATOR") {
    redirect("/");
  }

  const faultCodes = String(formData.get("faultCodes") ?? "")
    .split(",")
    .map((code) => code.trim())
    .filter((code) => code.length > 0);

  const payload = {
    id: String(formData.get("id") ?? ""),
    type: String(formData.get("type") ?? ""),
    location: {
      lat: Number(formData.get("lat")),
      lng: Number(formData.get("lng")),
    },
    fuelPct: Number(formData.get("fuelPct")),
    lastServiceDate: String(formData.get("lastServiceDate") ?? ""),
    faultCodes,
  };

  let response: Response;

  try {
    response = await fetch(`${getApiBaseUrl()}/api/v1/assets`, {
      method: "POST",
      cache: "no-store",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });
  } catch {
    redirect("/assets/new?error=Could%20not%20reach%20the%20API.");
  }

  if (response.status === 409) {
    redirect("/assets/new?error=That%20asset%20ID%20already%20exists.");
  }

  if (!response.ok) {
    redirect("/assets/new?error=Check%20the%20asset%20fields%20and%20try%20again.");
  }

  const body = (await response.json()) as { id?: unknown };
  redirect(`/assets/${typeof body.id === "string" ? body.id : ""}`);
}

export async function updateAssetAction(formData: FormData): Promise<void> {
  const headerStore = await headers();
  const assetId = String(formData.get("id") ?? "");

  try {
    assertSameOrigin(headerStore.get("origin"), getAppOrigin());
  } catch {
    redirect(`/assets/${assetId}?error=This%20request%20was%20rejected.`);
  }

  const user = await fetchSessionUser();
  const token = await readAccessToken();

  if (!user || !token || user.role !== "OPERATOR") {
    redirect("/");
  }

  const faultCodes = String(formData.get("faultCodes") ?? "")
    .split(",")
    .map((code) => code.trim())
    .filter((code) => code.length > 0);

  const payload = {
    version: Number(formData.get("version")),
    type: String(formData.get("type") ?? ""),
    location: {
      lat: Number(formData.get("lat")),
      lng: Number(formData.get("lng")),
    },
    fuelPct: Number(formData.get("fuelPct")),
    lastServiceDate: String(formData.get("lastServiceDate") ?? ""),
    faultCodes,
  };

  let response: Response;

  try {
    response = await fetch(
      `${getApiBaseUrl()}/api/v1/assets/${encodeURIComponent(assetId)}`,
      {
        method: "PATCH",
        cache: "no-store",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      },
    );
  } catch {
    redirect(`/assets/${assetId}?error=Could%20not%20reach%20the%20API.`);
  }

  if (response.status === 409) {
    redirect(
      `/assets/${assetId}?error=This%20asset%20changed.%20Reload%20and%20try%20again.`,
    );
  }

  if (!response.ok) {
    redirect(`/assets/${assetId}?error=Check%20the%20asset%20fields%20and%20try%20again.`);
  }

  redirect(`/assets/${assetId}`);
}

export async function recordReadingAction(formData: FormData): Promise<void> {
  const headerStore = await headers();
  const assetId = String(formData.get("assetId") ?? "");

  try {
    assertSameOrigin(headerStore.get("origin"), getAppOrigin());
  } catch {
    redirect(`/assets/${assetId}?error=This%20request%20was%20rejected.`);
  }

  const user = await fetchSessionUser();
  const token = await readAccessToken();

  if (!user || !token || user.role !== "OPERATOR") {
    redirect("/");
  }

  const faultCodes = String(formData.get("faultCodes") ?? "")
    .split(",")
    .map((code) => code.trim())
    .filter((code) => code.length > 0);

  const payload = {
    assetId,
    observedAt: String(formData.get("observedAt") ?? ""),
    source: String(formData.get("source") ?? ""),
    type: String(formData.get("type") ?? ""),
    location: {
      lat: Number(formData.get("lat")),
      lng: Number(formData.get("lng")),
    },
    fuelPct: Number(formData.get("fuelPct")),
    lastServiceDate: String(formData.get("lastServiceDate") ?? ""),
    faultCodes,
  };

  let response: Response;

  try {
    response = await fetch(`${getApiBaseUrl()}/api/v1/readings`, {
      method: "POST",
      cache: "no-store",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });
  } catch {
    redirect(`/assets/${assetId}?error=Could%20not%20reach%20the%20API.`);
  }

  if (!response.ok) {
    redirect(
      `/assets/${assetId}?error=Check%20the%20reading%20fields%20and%20try%20again.`,
    );
  }

  const body = (await response.json()) as {
    applied?: unknown;
    reason?: unknown;
  };

  if (body.applied === false && body.reason === "duplicate") {
    redirect(`/assets/${assetId}?error=That%20reading%20was%20already%20applied.`);
  }

  if (body.applied === false && body.reason === "outdated") {
    redirect(`/assets/${assetId}?error=That%20reading%20is%20older%20than%20the%20stored%20reading.`);
  }

  redirect(`/assets/${assetId}`);
}
