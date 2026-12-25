"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getApiBaseUrl } from "../../lib/api";
import { assertSameOrigin } from "../../lib/assert-same-origin";
import {
  sanitizeFaultCodes,
  sanitizeNumber,
  sanitizeText,
} from "../../lib/sanitize-input";
import {
  fetchSessionUser,
  getAppOrigin,
  readAccessToken,
} from "../../lib/session";

function readAssetForm(formData: FormData) {
  return {
    type: sanitizeText(formData.get("type"), 20),
    location: {
      lat: sanitizeNumber(formData.get("lat")),
      lng: sanitizeNumber(formData.get("lng")),
    },
    fuelPct: sanitizeNumber(formData.get("fuelPct")),
    lastServiceDate: sanitizeText(formData.get("lastServiceDate"), 10),
    faultCodes: sanitizeFaultCodes(formData.get("faultCodes")),
  };
}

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

  const payload = {
    id: sanitizeText(formData.get("id"), 40),
    ...readAssetForm(formData),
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
  const assetId = sanitizeText(formData.get("id"), 40);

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

  const payload = {
    version: sanitizeNumber(formData.get("version")),
    ...readAssetForm(formData),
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
  const assetId = sanitizeText(formData.get("assetId"), 40);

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

  const payload = {
    assetId,
    observedAt: sanitizeText(formData.get("observedAt"), 40),
    source: sanitizeText(formData.get("source"), 80),
    ...readAssetForm(formData),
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
