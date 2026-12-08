import { describe, expect, it } from "vitest";
import { orqadSiteHref } from "./OrqadSiteLink";

describe("orqadSiteHref", () => {
  it("falls back to this server's landing page", () => {
    expect(orqadSiteHref(undefined)).toBe("/");
    expect(orqadSiteHref("  ")).toBe("/");
  });

  it("uses the configured landing domain", () => {
    expect(orqadSiteHref("https://site.example.com")).toBe("https://site.example.com/");
    expect(orqadSiteHref("https://site.example.com/")).toBe("https://site.example.com/");
  });
});
