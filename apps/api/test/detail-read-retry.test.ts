import { describe, expect, it } from "vitest";
import {
  DETAIL_READ_ATTEMPT_LIMIT,
  decideLostVersionRace,
} from "../src/modules/assets/detail-read-retry.js";

describe("decideLostVersionRace", () => {
  it("retries until the fixed attempt limit", () => {
    expect(DETAIL_READ_ATTEMPT_LIMIT).toBe(3);
    expect(decideLostVersionRace(1)).toBe("retry");
    expect(decideLostVersionRace(2)).toBe("retry");
  });

  it("gives up after the fixed attempt limit", () => {
    expect(decideLostVersionRace(3)).toBe("give-up");
  });
});
