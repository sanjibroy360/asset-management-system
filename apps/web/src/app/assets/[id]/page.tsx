import { notFound } from "next/navigation";
import { ApiRequestError, fetchAsset, type Asset } from "../../../lib/api";
import { requirePageSession } from "../../../lib/session";
import { StatusBadge } from "../../status-badge";

export const dynamic = "force-dynamic";

export default async function AssetDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requirePageSession();
  const { id } = await params;
  let asset: Asset | null;

  try {
    asset = await fetchAsset(id);
  } catch (error) {
    const message =
      error instanceof ApiRequestError
        ? error.message
        : "The asset could not be loaded. Reload and try again.";

    return (
      <main>
        <p>
          <a className="back-link" href="/">
            Back to assets
          </a>
        </p>
        <h1>Asset</h1>
        <section className="panel">
          <h2>Could not load asset</h2>
          <p>{message}</p>
        </section>
      </main>
    );
  }

  if (!asset) {
    notFound();
  }

  return (
    <main>
      <p>
        <a className="back-link" href="/">
          Back to assets
        </a>
      </p>
      <h1>{asset.id}</h1>
      <p>
        <StatusBadge status={asset.status} />
      </p>
      <dl className="detail-grid">
        <div>
          <dt>Type</dt>
          <dd>{asset.type}</dd>
        </div>
        <div>
          <dt>Fuel</dt>
          <dd>{asset.fuelPct}%</dd>
        </div>
        <div>
          <dt>Last service</dt>
          <dd>{asset.lastServiceDate}</dd>
        </div>
        <div>
          <dt>Location</dt>
          <dd>
            {asset.location.lat}, {asset.location.lng}
          </dd>
        </div>
        <div>
          <dt>Fault codes</dt>
          <dd>
            {asset.faultCodes.length === 0 ? "None" : asset.faultCodes.join(", ")}
          </dd>
        </div>
        <div>
          <dt>Version</dt>
          <dd>{asset.version}</dd>
        </div>
      </dl>
      <section className="panel">
        <h2>Why this status</h2>
        {asset.statusReasons.length === 0 ? (
          <p>No matching rules.</p>
        ) : (
          <ul className="reason-list">
            {asset.statusReasons.map((reason) => (
              <li key={`${asset.id}-${reason.ruleId}`}>
                {reason.message} ({reason.severity})
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
