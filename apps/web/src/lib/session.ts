import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getApiBaseUrl } from "./api";

export const accessTokenCookie = "access_token";

export type SessionUser = {
  id: string;
  email: string;
  role: "VIEWER" | "OPERATOR";
};

export function getAppOrigin(): string {
  const origin = process.env.APP_ORIGIN;

  if (!origin) {
    throw new Error("APP_ORIGIN is required");
  }

  return origin;
}

export async function readAccessToken(): Promise<string | undefined> {
  const store = await cookies();
  return store.get(accessTokenCookie)?.value;
}

export async function fetchSessionUser(): Promise<SessionUser | null> {
  const token = await readAccessToken();

  if (!token) {
    return null;
  }

  let response: Response;

  try {
    response = await fetch(`${getApiBaseUrl()}/api/v1/auth/me`, {
      cache: "no-store",
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch {
    return null;
  }

  if (!response.ok) {
    return null;
  }

  const body = (await response.json()) as Partial<SessionUser>;

  if (
    typeof body.id !== "string" ||
    typeof body.email !== "string" ||
    (body.role !== "VIEWER" && body.role !== "OPERATOR")
  ) {
    return null;
  }

  return { id: body.id, email: body.email, role: body.role };
}

export async function requirePageSession(): Promise<SessionUser> {
  const user = await fetchSessionUser();

  if (!user) {
    redirect("/login");
  }

  return user;
}

export function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 15 * 60,
  };
}
