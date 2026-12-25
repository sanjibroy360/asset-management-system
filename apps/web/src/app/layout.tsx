import type { ReactNode } from "react";
import { logoutAction } from "./actions/auth";
import { fetchSessionUser } from "../lib/session";
import "./globals.css";

export default async function RootLayout({ children }: { children: ReactNode }) {
  const user = await fetchSessionUser();

  return (
    <html lang="en">
      <body>
        {user ? (
          <header className="topbar">
            <p>
              Signed in as {user.email}
            </p>
            <form action={logoutAction}>
              <button type="submit">Sign out</button>
            </form>
          </header>
        ) : null}
        {children}
      </body>
    </html>
  );
}
