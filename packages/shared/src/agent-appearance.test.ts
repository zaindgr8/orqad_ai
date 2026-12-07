import { describe, expect, it } from "vitest";
import { AGENT_PALETTE_IDS, agentAppearanceSchema, appearanceForPalette, legacyAgentAppearance, randomAgentAppearance, resolveAgentAppearance, agentAvatarUrl } from "./agent-appearance.js";
import { renderAgentSvg } from "./cliplab/static.js";
import { ORQAD_FACE_TONES, orqadToneForPalette } from "./orqad-face.js";

describe("agent appearance", () => {
  it("assigns only the 17 permanent cap palettes", () => {
    for (let i = 0; i < 100; i++) expect(AGENT_PALETTE_IDS).toContain(randomAgentAppearance().paletteId);
    expect(agentAppearanceSchema.safeParse({ schemaVersion: 1, characterVersion: "cap-v1", paletteId: "muted-dream" }).success).toBe(false);
  });
  it("preserves a saved appearance and resolves legacy IDs deterministically", () => {
    const appearance = appearanceForPalette("deep-tide");
    expect(resolveAgentAppearance(appearance, "different-id")).toEqual(appearance);
    expect(resolveAgentAppearance(null, "agent-1")).toEqual(legacyAgentAppearance("agent-1"));
    expect(legacyAgentAppearance("agent-1")).toEqual(legacyAgentAppearance("agent-1"));
    expect(agentAvatarUrl(appearance, 24, 2)).toBe("/api/agent-avatars/cap-v1/deep-tide/rest.png?size=24&scale=2&style=orqad-v1");
  });
  it("uses a private asset URL for custom avatars while retaining the fallback palette", () => {
    const appearance = { ...appearanceForPalette("deep-tide"), customAvatarAssetId: "22222222-2222-4222-8222-222222222222" };
    expect(resolveAgentAppearance(appearance)).toEqual(appearance);
    expect(agentAvatarUrl(appearance, 128, 2, "rest", false, "transparent", "portrait")).toBe("/api/assets/22222222-2222-4222-8222-222222222222/content");
    expect(agentAppearanceSchema.safeParse({ ...appearance, customAvatarAssetId: "https://example.test/image" }).success).toBe(false);
  });
  it("renders an Orqad teammate face without a browser, at the requested density", () => {
    const appearance = appearanceForPalette("bubblegum-sky");
    const small = renderAgentSvg(appearance, 16, 2);
    expect(small).toContain('width="32"');
    expect(small).toContain('viewBox="0 0 48 48"');
    expect(renderAgentSvg(appearance, 24, 2)).toBe(renderAgentSvg(appearance, 24, 2));
    // Each saved palette keeps one brand colour everywhere.
    expect(renderAgentSvg(appearance, 24, 1)).toContain(`fill="${ORQAD_FACE_TONES[orqadToneForPalette("bubblegum-sky")].fill}"`);
  });
  it("draws state on the face and greys out muted agents", () => {
    const appearance = appearanceForPalette("coral-mint");
    expect(renderAgentSvg(appearance, 64, 1, "success")).not.toBe(renderAgentSvg(appearance, 64, 1, "idle"));
    expect(renderAgentSvg(appearance, 64, 1, "sleepy")).not.toBe(renderAgentSvg(appearance, 64, 1, "idle"));
    expect(renderAgentSvg(appearance, 64, 1, "idle", true)).toContain('fill="#D9D4E6"');
    expect(agentAvatarUrl(appearance, 256, 2, "rest", false, "transparent", "portrait")).toBe("/api/agent-avatars/cap-v1/coral-mint/rest.png?size=256&scale=2&view=portrait&style=orqad-v1");
  });
  it("uses a separate URL for opaque Slack exports without changing ordinary portraits", () => {
    const appearance = appearanceForPalette("cherry-pop");
    expect(agentAvatarUrl(appearance, 512, 1, "rest", false, "paperclip-dark")).toBe("/api/agent-avatars/cap-v1/cherry-pop/rest.png?size=512&scale=1&background=paperclip-dark&style=orqad-v1");
    expect(agentAvatarUrl(appearance)).not.toContain("background=");
  });
});
