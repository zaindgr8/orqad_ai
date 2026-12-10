import type { AiProviderRouting } from "@paperclipai/shared";

type Protocol = AiProviderRouting["protocol"];

/** A well-known API-key provider, saved as an ordinary custom gateway connection. */
export interface AiProviderPreset {
  id: string;
  name: string;
  description: string;
  /** Suggested model IDs. They stay editable, since providers rename models often. */
  models: readonly string[];
  /** Base URL for each API format the provider offers. */
  baseUrls: Partial<Record<Protocol, string>>;
}

export const AI_PROVIDER_PRESETS: readonly AiProviderPreset[] = [
  {
    id: "kimi",
    name: "Kimi",
    description: "Moonshot AI API key",
    models: ["kimi-k3.1-pro"],
    baseUrls: { chat: "https://api.moonshot.ai/v1", messages: "https://api.moonshot.ai/anthropic" },
  },
  {
    id: "deepseek",
    name: "DeepSeek",
    description: "DeepSeek API key",
    models: ["deepseek-v4-pro", "deepseek-v4-flash"],
    baseUrls: { chat: "https://api.deepseek.com/v1", messages: "https://api.deepseek.com/anthropic" },
  },
  {
    id: "nvidia",
    name: "NVIDIA",
    description: "Kimi and other models with an NVIDIA API key",
    models: ["moonshotai/kimi-k3.1-pro"],
    baseUrls: { chat: "https://integrate.api.nvidia.com/v1" },
  },
  {
    id: "zai",
    name: "Z.AI",
    description: "GLM models with a Z.AI API key",
    models: ["glm-5.4"],
    baseUrls: { chat: "https://api.z.ai/api/paas/v4" },
  },
  {
    id: "qwen",
    name: "Qwen",
    description: "Alibaba Cloud API key",
    models: ["qwen4-max"],
    baseUrls: { chat: "https://dashscope-intl.aliyuncs.com/compatible-mode/v1" },
  },
  {
    id: "mistral",
    name: "Mistral",
    description: "Mistral API key",
    models: ["mistral-large-latest"],
    baseUrls: { chat: "https://api.mistral.ai/v1" },
  },
  {
    id: "groq",
    name: "Groq",
    description: "Fast open models with a Groq API key",
    models: ["openai/gpt-oss-120b"],
    baseUrls: { chat: "https://api.groq.com/openai/v1" },
  },
];

/** Presets an agent can use. Without a required format, any preset qualifies. */
export function aiProviderPresetsFor(protocol: Protocol | undefined): readonly AiProviderPreset[] {
  return protocol ? AI_PROVIDER_PRESETS.filter(p => p.baseUrls[protocol]) : AI_PROVIDER_PRESETS;
}

/** Chat Completions is the format nearly every provider offers, so it is the default. */
export function aiProviderPresetProtocol(preset: AiProviderPreset, required: Protocol | undefined): Protocol {
  return required && preset.baseUrls[required] ? required : "chat";
}
