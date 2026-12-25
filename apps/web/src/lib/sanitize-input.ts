function stripControlCharacters(value: string): string {
  let cleaned = "";

  for (const character of value) {
    const code = character.charCodeAt(0);
    if (code >= 32 && code !== 127) {
      cleaned += character;
    }
  }

  return cleaned;
}

export function sanitizeText(
  value: FormDataEntryValue | string | null | undefined,
  maxLength: number,
): string {
  const raw = typeof value === "string" ? value : "";
  return stripControlCharacters(raw).trim().slice(0, maxLength);
}

export function sanitizeEmail(
  value: FormDataEntryValue | string | null | undefined,
): string {
  return sanitizeText(value, 254).toLowerCase();
}

export function sanitizePassword(
  value: FormDataEntryValue | string | null | undefined,
): string {
  const raw = typeof value === "string" ? value : "";
  return stripControlCharacters(raw).slice(0, 200);
}

export function sanitizeFaultCodes(
  value: FormDataEntryValue | string | null | undefined,
): string[] {
  return sanitizeText(value, 500)
    .split(",")
    .map((code) => sanitizeText(code, 40))
    .filter((code) => code.length > 0);
}

export function sanitizeNumber(
  value: FormDataEntryValue | string | null | undefined,
): number {
  return Number(sanitizeText(value, 40));
}
