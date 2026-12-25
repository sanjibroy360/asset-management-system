import { loginAction } from "../actions/auth";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string | string[] }>;
}) {
  const params = await searchParams;
  const error = Array.isArray(params.error) ? params.error[0] : params.error;

  return (
    <main>
      <h1>Sign in</h1>
      <p>Use a demo account to view assets.</p>
      {error ? (
        <section className="panel">
          <p>{error}</p>
        </section>
      ) : null}
      <form action={loginAction} className="panel">
        <p>
          <label htmlFor="email">Email</label>
          <br />
          <input id="email" name="email" type="email" autoComplete="username" maxLength={254} required />
        </p>
        <p>
          <label htmlFor="password">Password</label>
          <br />
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            maxLength={200}
            required
          />
        </p>
        <button type="submit">Sign in</button>
      </form>
    </main>
  );
}
