export function isSameOrigin(
  originHeader: string | null,
  appOrigin: string,
): boolean {
  return originHeader === appOrigin;
}

export function assertSameOrigin(
  originHeader: string | null,
  appOrigin: string,
): void {
  if (!isSameOrigin(originHeader, appOrigin)) {
    throw new Error("ORIGIN_MISMATCH");
  }
}
