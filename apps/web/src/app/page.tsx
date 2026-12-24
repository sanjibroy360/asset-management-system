const apiBaseUrl = process.env.API_BASE_URL ?? "http://localhost:4000";

type MessageResponse = {
  message: string;
};

async function readApiMessage(): Promise<
  { ok: true; message: string } | { ok: false; error: string }
> {
  try {
    const response = await fetch(`${apiBaseUrl}/api/v1/message`, {
      cache: "no-store",
    });

    if (!response.ok) {
      return {
        ok: false,
        error: `The API returned HTTP ${response.status}. Start the API and try again.`,
      };
    }

    const body = (await response.json()) as MessageResponse;

    if (typeof body.message !== "string" || body.message.length === 0) {
      return {
        ok: false,
        error: "The API response did not include a message.",
      };
    }

    return { ok: true, message: body.message };
  } catch {
    return {
      ok: false,
      error: "Could not reach the API. Start the API and reload.",
    };
  }
}

export default async function HomePage() {
  const result = await readApiMessage();

  return (
    <main>
      <h1>Asset Status Service</h1>
      {result.ok ? <p>{result.message}</p> : <p>{result.error}</p>}
    </main>
  );
}
