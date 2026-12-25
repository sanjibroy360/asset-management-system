const millisecondsPerDay = 86_400_000;

export function daysSinceService(lastServiceDate: string, now: Date): number {
  const serviceUtc = Date.parse(`${lastServiceDate}T00:00:00.000Z`);

  if (Number.isNaN(serviceUtc)) {
    throw new Error("lastServiceDate must be a UTC calendar date");
  }

  const nowUtc = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate(),
  );

  return Math.round((nowUtc - serviceUtc) / millisecondsPerDay);
}
