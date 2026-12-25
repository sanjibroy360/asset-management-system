import { ApiRequestError, fetchAssetList, type Asset } from "../lib/api";
import { requirePageSession } from "../lib/session";
import { StatusBadge } from "./status-badge";

export const dynamic = "force-dynamic";

const pageSize = 20;

function parsePage(value: string | string[] | undefined): number {
  const raw = Array.isArray(value) ? value[0] : value;
  const parsed = Number(raw ?? "1");
  return Number.isInteger(parsed) && parsed > 0 ? parsed : 1;
}

function ReasonList({ asset }: { asset: Asset }) {
  if (asset.statusReasons.length === 0) {
    return <p>No matching rules.</p>;
  }

  return (
    <ul className="reason-list">
      {asset.statusReasons.map((reason) => (
        <li key={`${asset.id}-${reason.ruleId}`}>{reason.message}</li>
      ))}
    </ul>
  );
}

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string | string[] }>;
}) {
  await requirePageSession();
  const params = await searchParams;
  const page = parsePage(params.page);

  try {
    const result = await fetchAssetList(page, pageSize);
    const pageCount = Math.max(1, Math.ceil(result.total / result.pageSize));

    return (
      <main>
        <h1>Assets</h1>
        <p>
          {result.total} asset{result.total === 1 ? "" : "s"} from the status
          service.
        </p>
        {result.items.length === 0 ? (
          <section className="panel">
            <h2>No assets to show</h2>
            <p>The API returned an empty page. Seed the database and reload.</p>
          </section>
        ) : (
          <>
            <div className="asset-cards">
              {result.items.map((asset) => (
                <article className="asset-card" key={asset.id}>
                  <h2>
                    <a href={`/assets/${asset.id}`}>{asset.id}</a>
                  </h2>
                  <p>
                    <StatusBadge status={asset.status} />
                  </p>
                  <p>
                    {asset.type} · fuel {asset.fuelPct}% · serviced{" "}
                    {asset.lastServiceDate}
                  </p>
                  <ReasonList asset={asset} />
                </article>
              ))}
            </div>
            <table className="asset-table">
              <thead>
                <tr>
                  <th>Asset</th>
                  <th>Type</th>
                  <th>Fuel</th>
                  <th>Last service</th>
                  <th>Status</th>
                  <th>Reasons</th>
                </tr>
              </thead>
              <tbody>
                {result.items.map((asset) => (
                  <tr key={asset.id}>
                    <td>
                      <a href={`/assets/${asset.id}`}>{asset.id}</a>
                    </td>
                    <td>{asset.type}</td>
                    <td>{asset.fuelPct}%</td>
                    <td>{asset.lastServiceDate}</td>
                    <td>
                      <StatusBadge status={asset.status} />
                    </td>
                    <td>
                      <ReasonList asset={asset} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <nav className="pager" aria-label="Asset list pages">
              {page > 1 ? (
                <a href={`/?page=${page - 1}`}>Previous</a>
              ) : (
                <span>Previous</span>
              )}
              <span>
                Page {result.page} of {pageCount}
              </span>
              {page < pageCount ? (
                <a href={`/?page=${page + 1}`}>Next</a>
              ) : (
                <span>Next</span>
              )}
            </nav>
          </>
        )}
      </main>
    );
  } catch (error) {
    const message =
      error instanceof ApiRequestError
        ? error.message
        : "The asset list could not be loaded. Reload and try again.";

    return (
      <main>
        <h1>Assets</h1>
        <section className="panel">
          <h2>Could not load assets</h2>
          <p>{message}</p>
        </section>
      </main>
    );
  }
}
