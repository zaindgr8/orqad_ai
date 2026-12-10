import { describe, expect, it } from "vitest";
import { aiProviderRoutingSchema, createAiConnectionSchema } from "@paperclipai/shared";
import { AI_PROVIDER_PRESETS, aiProviderPresetProtocol, aiProviderPresetsFor } from "./provider-presets";

describe("AI provider presets", () => {
  it("saves every preset and format as a valid connection", () => {
    for (const preset of AI_PROVIDER_PRESETS) {
      for (const [protocol, baseUrl] of Object.entries(preset.baseUrls)) {
        const routing = aiProviderRoutingSchema.parse({ kind: "gateway", protocol, baseUrl, models: preset.models.map(id => ({ id })) });
        expect(createAiConnectionSchema.safeParse({
          provider: protocol === "messages" ? "anthropic" : "openai",
          method: "api_key", name: preset.name, ownership: "shared", allAgents: true, agentIds: [], routing, apiKey: "test-key",
        }).success, `${preset.id} ${protocol}`).toBe(true);
      }
    }
  });

  it("offers only presets that speak the agent's API format", () => {
    expect(aiProviderPresetsFor("messages").map(p => p.id)).toEqual(["kimi", "deepseek"]);
    expect(aiProviderPresetsFor("responses")).toEqual([]);
    expect(aiProviderPresetsFor("chat")).toEqual(AI_PROVIDER_PRESETS);
    expect(aiProviderPresetsFor(undefined)).toEqual(AI_PROVIDER_PRESETS);
  });

  it("defaults to Chat Completions", () => {
    const kimi = AI_PROVIDER_PRESETS.find(p => p.id === "kimi")!;
    expect(aiProviderPresetProtocol(kimi, undefined)).toBe("chat");
    expect(aiProviderPresetProtocol(kimi, "messages")).toBe("messages");
  });
});
