import { describe, expect, it } from "vitest";
import { orqadAppHref } from "./Landing";

describe("orqadAppHref", () => {
  it("keeps app buttons in-app when no separate app address is configured", () => {
    expect(orqadAppHref(undefined)).toBeNull();
    expect(orqadAppHref("   ")).toBeNull();
  });

  it("points app buttons at the configured app's home, without a doubled slash", () => {
    expect(orqadAppHref("https://app.example.com")).toBe("https://app.example.com/home");
    expect(orqadAppHref("https://app.example.com/")).toBe("https://app.example.com/home");
  });
});
