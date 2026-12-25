import { notFound } from "next/navigation";
import { recordReadingAction, updateAssetAction } from "../../actions/assets";
import { ApiRequestError, fetchAsset, type Asset } from "../../../lib/api";
import { requirePageSession } from "../../../lib/session";
import { StatusBadge } from "../../status-badge";

export const dynamic = "force-dynamic";

export default async function AssetDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string | string[] }>;
}) {
  const user = await requirePageSession();
  const { id } = await params;
  const query = await searchParams;
  const error = Array.isArray(query.error) ? query.error[0] : query.error;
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
      {error ? (
        <section className="panel">
          <p>{error}</p>
        </section>
      ) : null}
      {user.role === "OPERATOR" ? (
        <form action={updateAssetAction} className="panel">
          <h2>Edit asset</h2>
          <input type="hidden" name="id" value={asset.id} />
          <input type="hidden" name="version" value={asset.version} />
          <p>
            <label htmlFor="type">Type</label>
            <br />
            <select id="type" name="type" defaultValue={asset.type}>
              <option value="vehicle">vehicle</option>
              <option value="generator">generator</option>
              <option value="radio">radio</option>
            </select>
          </p>
          <p>
            <label htmlFor="lat">Latitude</label>
            <br />
            <input
              id="lat"
              name="lat"
              type="number"
              step="any"
              defaultValue={asset.location.lat}
              required
            />
          </p>
          <p>
            <label htmlFor="lng">Longitude</label>
            <br />
            <input
              id="lng"
              name="lng"
              type="number"
              step="any"
              defaultValue={asset.location.lng}
              required
            />
          </p>
          <p>
            <label htmlFor="fuelPct">Fuel %</label>
            <br />
            <input
              id="fuelPct"
              name="fuelPct"
              type="number"
              min="0"
              max="100"
              step="any"
              defaultValue={asset.fuelPct}
              required
            />
          </p>
          <p>
            <label htmlFor="lastServiceDate">Last service date</label>
            <br />
            <input
              id="lastServiceDate"
              name="lastServiceDate"
              type="date"
              defaultValue={asset.lastServiceDate}
              required
            />
          </p>
          <p>
            <label htmlFor="faultCodes">Fault codes (comma separated)</label>
            <br />
            <textarea
              id="faultCodes"
              name="faultCodes"
              maxLength={500}
              rows={2}
              defaultValue={asset.faultCodes.join(", ")}
            />
          </p>
          <button type="submit">Save changes</button>
        </form>
      ) : null}
      {user.role === "OPERATOR" ? (
        <form action={recordReadingAction} className="panel">
          <h2>Record reading</h2>
          <input type="hidden" name="assetId" value={asset.id} />
          <p>
            <label htmlFor="readingObservedAt">Observed at (UTC)</label>
            <br />
            <input
              id="readingObservedAt"
              name="observedAt"
              maxLength={40}
              defaultValue={new Date().toISOString()}
              required
            />
          </p>
          <p>
            <label htmlFor="readingSource">Source</label>
            <br />
            <input
              id="readingSource"
              name="source"
              maxLength={80}
              defaultValue="operator"
              required
            />
          </p>
          <p>
            <label htmlFor="readingType">Type</label>
            <br />
            <select id="readingType" name="type" defaultValue={asset.type}>
              <option value="vehicle">vehicle</option>
              <option value="generator">generator</option>
              <option value="radio">radio</option>
            </select>
          </p>
          <p>
            <label htmlFor="readingLat">Latitude</label>
            <br />
            <input
              id="readingLat"
              name="lat"
              type="number"
              step="any"
              defaultValue={asset.location.lat}
              required
            />
          </p>
          <p>
            <label htmlFor="readingLng">Longitude</label>
            <br />
            <input
              id="readingLng"
              name="lng"
              type="number"
              step="any"
              defaultValue={asset.location.lng}
              required
            />
          </p>
          <p>
            <label htmlFor="readingFuelPct">Fuel %</label>
            <br />
            <input
              id="readingFuelPct"
              name="fuelPct"
              type="number"
              min="0"
              max="100"
              step="any"
              defaultValue={asset.fuelPct}
              required
            />
          </p>
          <p>
            <label htmlFor="readingLastServiceDate">Last service date</label>
            <br />
            <input
              id="readingLastServiceDate"
              name="lastServiceDate"
              type="date"
              defaultValue={asset.lastServiceDate}
              required
            />
          </p>
          <p>
            <label htmlFor="readingFaultCodes">Fault codes (comma separated)</label>
            <br />
            <textarea
              id="readingFaultCodes"
              name="faultCodes"
              maxLength={500}
              rows={2}
              defaultValue={asset.faultCodes.join(", ")}
            />
          </p>
          <button type="submit">Record reading</button>
        </form>
      ) : null}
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
