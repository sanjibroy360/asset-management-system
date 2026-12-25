import { redirect } from "next/navigation";
import { createAssetAction } from "../../actions/assets";
import { requirePageSession } from "../../../lib/session";

export const dynamic = "force-dynamic";

export default async function NewAssetPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string | string[] }>;
}) {
  const user = await requirePageSession();

  if (user.role !== "OPERATOR") {
    redirect("/");
  }

  const params = await searchParams;
  const error = Array.isArray(params.error) ? params.error[0] : params.error;

  return (
    <main>
      <h1>Add asset</h1>
      {error ? (
        <section className="panel">
          <p>{error}</p>
        </section>
      ) : null}
      <form action={createAssetAction} className="panel">
        <p>
          <label htmlFor="id">Asset ID</label>
          <br />
          <input id="id" name="id" maxLength={40} required />
        </p>
        <p>
          <label htmlFor="type">Type</label>
          <br />
          <select id="type" name="type" defaultValue="vehicle">
            <option value="vehicle">vehicle</option>
            <option value="generator">generator</option>
            <option value="radio">radio</option>
          </select>
        </p>
        <p>
          <label htmlFor="lat">Latitude</label>
          <br />
          <input id="lat" name="lat" type="number" step="any" required />
        </p>
        <p>
          <label htmlFor="lng">Longitude</label>
          <br />
          <input id="lng" name="lng" type="number" step="any" required />
        </p>
        <p>
          <label htmlFor="fuelPct">Fuel %</label>
          <br />
          <input id="fuelPct" name="fuelPct" type="number" min="0" max="100" step="any" required />
        </p>
        <p>
          <label htmlFor="lastServiceDate">Last service date</label>
          <br />
          <input id="lastServiceDate" name="lastServiceDate" type="date" required />
        </p>
        <p>
          <label htmlFor="faultCodes">Fault codes (comma separated)</label>
          <br />
          <textarea id="faultCodes" name="faultCodes" maxLength={500} rows={2} />
        </p>
        <button type="submit">Create asset</button>
      </form>
    </main>
  );
}
