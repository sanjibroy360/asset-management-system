"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { getApiBaseUrl } from "../../lib/api";
import { assertSameOrigin } from "../../lib/assert-same-origin";
import { sanitizeEmail, sanitizePassword } from "../../lib/sanitize-input";
import {
  accessTokenCookie,
  cookieOptions,
  getAppOrigin,
  readAccessToken,
} from "../../lib/session";

export async function loginAction(formData: FormData): Promise<void> {
  const headerStore = await headers();

  try {
    assertSameOrigin(headerStore.get("origin"), getAppOrigin());
  } catch {
    redirect("/login?error=This%20sign-in%20request%20was%20rejected.");
  }

  const email = sanitizeEmail(formData.get("email"));
  const password = sanitizePassword(formData.get("password"));

  let response: Response;

  try {
    response = await fetch(`${getApiBaseUrl()}/api/v1/auth/login`, {
      method: "POST",
      cache: "no-store",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
  } catch {
    redirect("/login?error=Could%20not%20reach%20the%20API.");
  }

  if (response.status === 429) {
    redirect(
      "/login?error=Too%20many%20login%20attempts.%20Try%20again%20later.",
    );
  }

  if (!response.ok) {
    redirect("/login?error=Invalid%20email%20or%20password.");
  }

  const body = (await response.json()) as { token?: unknown };

  if (typeof body.token !== "string" || body.token.length === 0) {
    redirect("/login?error=Sign-in%20failed.");
  }

  const store = await cookies();
  store.set(accessTokenCookie, body.token, cookieOptions());
  redirect("/");
}

export async function logoutAction(): Promise<void> {
  const headerStore = await headers();

  try {
    assertSameOrigin(headerStore.get("origin"), getAppOrigin());
  } catch {
    redirect("/");
  }

  const token = await readAccessToken();

  if (token) {
    try {
      await fetch(`${getApiBaseUrl()}/api/v1/auth/logout`, {
        method: "POST",
        cache: "no-store",
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch {
      // Cookie is still cleared when the API call fails.
    }
  }

  const store = await cookies();
  store.delete(accessTokenCookie);
  redirect("/login");
}
