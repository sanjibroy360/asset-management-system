import { requirePageSession } from "../../lib/session";

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const user = await requirePageSession();

  return (
    <main>
      <h1>Account</h1>
      <dl className="detail-grid">
        <div>
          <dt>Email</dt>
          <dd>{user.email}</dd>
        </div>
        <div>
          <dt>Role</dt>
          <dd>{user.role === "OPERATOR" ? "Operator" : "Viewer"}</dd>
        </div>
      </dl>
    </main>
  );
}
