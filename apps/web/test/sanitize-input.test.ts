import { describe, expect, it } from "vitest";
import {
  sanitizeEmail,
  sanitizeFaultCodes,
  sanitizePassword,
  sanitizeText,
} from "../src/lib/sanitize-input.js";

describe("frontend input sanitization", () => {
  it("trims text, strips control characters and limits length", () => {
    expect(sanitizeText("  AST-001\u0000  ", 40)).toBe("AST-001");
    expect(sanitizeText("a".repeat(50), 40)).toHaveLength(40);
  });

  it("normalises emails without changing passwords", () => {
    expect(sanitizeEmail(" Viewer@Example.com ")).toBe("viewer@example.com");
    expect(sanitizePassword("  keep spaces  ")).toBe("  keep spaces  ");
  });

  it("splits and sanitises fault-code lists", () => {
    expect(sanitizeFaultCodes(" E101, , E202\u0007 ")).toEqual(["E101", "E202"]);
  });
});
