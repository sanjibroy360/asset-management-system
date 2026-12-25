import { redirect } from "next/navigation";
import { ApiRequestError, fetchAudit, type AuditItem } from "../../lib/api";
import { requirePageSession } from "../../lib/session";

export const dynamic = "force-dynamic";

export default async function AuditPage() {
  const user = await requirePageSession();

  if (user.role !== "OPERATOR") {
    redirect("/");
  }

  let items: AuditItem[];

  try {
    items = await fetchAudit();
  } catch (error) {
    const message =
      error instanceof ApiRequestError
        ? error.message
        : "The audit list could not be loaded. Reload and try again.";

    return (
      <main>
        <h1>Audit</h1>
        <section className="panel">
          <h2>Could not load audit</h2>
          <p>{message}</p>
        </section>
      </main>
    );
  }

  return (
    <main>
      <h1>Audit</h1>
      {items.length === 0 ? (
        <section className="panel">
          <h2>No audit events</h2>
          <p>Changes will appear here after an Operator writes data.</p>
        </section>
      ) : (
        <table className="audit-table">
          <thead>
            <tr>
              <th>Time</th>
              <th>Actor</th>
              <th>Action</th>
              <th>Entity</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id}>
                <td>{item.at}</td>
                <td>{item.actorEmail ?? "unknown"}</td>
                <td>{item.action}</td>
                <td>
                  {item.entityType}
                  {item.entityId ? ` ${item.entityId}` : ""}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  );
}
