import { describe, expect, it } from "vitest";
import { refuseDefaultRuleDelete } from "../src/modules/rules/delete-rule-guard.js";

describe("refuseDefaultRuleDelete", () => {
  it("refuses deleting a default rule", () => {
    expect(refuseDefaultRuleDelete(true)).toBe(true);
  });

  it("allows deleting a custom rule", () => {
    expect(refuseDefaultRuleDelete(false)).toBe(false);
  });
});
