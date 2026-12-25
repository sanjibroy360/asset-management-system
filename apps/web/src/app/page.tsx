import {
  ApiRequestError,
  fetchAssetList,
  fetchAssetSummary,
  type Asset,
} from "../lib/api";
import { requirePageSession } from "../lib/session";
import { StatusBadge } from "./status-badge";

export const dynamic = "force-dynamic";

const pageSize = 20;
const statuses = ["OK", "WARNING", "CRITICAL"] as const;

function parsePage(value: string | string[] | undefined): number {
  const raw = Array.isArray(value) ? value[0] : value;
  const parsed = Number(raw ?? "1");
  return Number.isInteger(parsed) && parsed > 0 ? parsed : 1;
}

function parseStatus(value: string | string[] | undefined): string | undefined {
  const raw = Array.isArray(value) ? value[0] : value;
  return statuses.includes(raw as (typeof statuses)[number]) ? raw : undefined;
}

function listHref(page: number, status?: string): string {
  const params = new URLSearchParams();
  if (page > 1) {
    params.set("page", String(page));
  }
  if (status) {
    params.set("status", status);
  }
  const query = params.toString();
  return query ? `/?${query}` : "/";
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
  searchParams: Promise<{
    page?: string | string[];
    status?: string | string[];
  }>;
}) {
  await requirePageSession();
  const params = await searchParams;
  const page = parsePage(params.page);
  const status = parseStatus(params.status);

  try {
    const [summary, result] = await Promise.all([
      fetchAssetSummary(),
      fetchAssetList(page, pageSize, status),
    ]);
    const pageCount = Math.max(1, Math.ceil(result.total / result.pageSize));

    return (
      <main>
        <h1>Assets</h1>
        <p>
          {summary.total} asset{summary.total === 1 ? "" : "s"} from the status
          service.
        </p>
        <nav className="panel" aria-label="Asset status counts">
          <p>
            <a href="/">All {summary.total}</a>
            {" · "}
            <a href="/?status=OK">OK {summary.counts.OK}</a>
            {" · "}
            <a href="/?status=WARNING">Warning {summary.counts.WARNING}</a>
            {" · "}
            <a href="/?status=CRITICAL">Critical {summary.counts.CRITICAL}</a>
          </p>
        </nav>
        {result.items.length === 0 ? (
          <section className="panel">
            <h2>No assets to show</h2>
            <p>No assets match this list. Change the status filter or seed the database.</p>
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
                <a href={listHref(page - 1, status)}>Previous</a>
              ) : (
                <span>Previous</span>
              )}
              <span>
                Page {result.page} of {pageCount}
              </span>
              {page < pageCount ? (
                <a href={listHref(page + 1, status)}>Next</a>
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
