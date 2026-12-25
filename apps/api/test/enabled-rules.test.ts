import { describe, expect, it } from "vitest";
import { wouldLeaveNoEnabledRule } from "../src/modules/rules/enabled-rules.js";

const rules = [
  { id: "low-fuel", enabled: true },
  { id: "very-low-fuel", enabled: true },
  { id: "custom-off", enabled: false },
];

describe("wouldLeaveNoEnabledRule", () => {
  it("allows creating a disabled rule while another rule stays enabled", () => {
    expect(
      wouldLeaveNoEnabledRule(rules, { type: "create", enabled: false }),
    ).toBe(false);
  });

  it("rejects disabling the last enabled rule", () => {
    expect(
      wouldLeaveNoEnabledRule(
        [{ id: "low-fuel", enabled: true }],
        { type: "update", id: "low-fuel", enabled: false },
      ),
    ).toBe(true);
  });

  it("allows disabling one of two enabled rules", () => {
    expect(
      wouldLeaveNoEnabledRule(rules, {
        type: "update",
        id: "low-fuel",
        enabled: false,
      }),
    ).toBe(false);
  });

  it("rejects deleting the last enabled rule", () => {
    expect(
      wouldLeaveNoEnabledRule(
        [
          { id: "custom-on", enabled: true },
          { id: "custom-off", enabled: false },
        ],
        { type: "delete", id: "custom-on" },
      ),
    ).toBe(true);
  });

  it("allows deleting a disabled custom rule", () => {
    expect(
      wouldLeaveNoEnabledRule(rules, { type: "delete", id: "custom-off" }),
    ).toBe(false);
  });
});
