import { describe, expect, it } from "vitest";
import { withRuleWriteLock } from "../src/modules/rules/rule-write-lock.js";

describe("withRuleWriteLock", () => {
  it("runs overlapping writes one after another", async () => {
    const order: string[] = [];

    const first = withRuleWriteLock(async () => {
      order.push("first-start");
      await new Promise((resolve) => setTimeout(resolve, 20));
      order.push("first-end");
      return 1;
    });

    const second = withRuleWriteLock(async () => {
      order.push("second-start");
      order.push("second-end");
      return 2;
    });

    await expect(Promise.all([first, second])).resolves.toEqual([1, 2]);
    expect(order).toEqual([
      "first-start",
      "first-end",
      "second-start",
      "second-end",
    ]);
  });
});
