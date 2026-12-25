export const DETAIL_READ_ATTEMPT_LIMIT = 3;

export function decideLostVersionRace(
  attempt: number,
  limit: number = DETAIL_READ_ATTEMPT_LIMIT,
): "retry" | "give-up" {
  return attempt < limit ? "retry" : "give-up";
}
