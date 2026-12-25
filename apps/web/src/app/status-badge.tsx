export function StatusBadge({ status }: { status: string }) {
  const normalized = status.toUpperCase();
  const className =
    normalized === "OK"
      ? "status status-ok"
      : normalized === "WARNING"
        ? "status status-warning"
        : "status status-critical";
  const label =
    normalized === "OK"
      ? "OK"
      : normalized === "WARNING"
        ? "Warning"
        : normalized === "CRITICAL"
          ? "Critical"
          : status;

  return <span className={className}>{label}</span>;
}
