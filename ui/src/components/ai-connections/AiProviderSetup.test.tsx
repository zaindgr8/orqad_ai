// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { AiProviderSetup } from "./AiProviderSetup";

const create = vi.hoisted(() => vi.fn());
vi.mock("@/api/ai-connections", () => ({ aiConnectionsApi: { create, list: async () => ({ currentUserId: "user", canManageConnections: true, connections: [] }) } }));
vi.mock("@/api/agents", () => ({ agentsApi: { list: async () => [] } }));
vi.mock("@/pages/apps/AppLogo", () => ({ AppLogo: () => null }));
vi.mock("@/features/connections/ConnectionSetupFlow", () => ({ ConnectionAccessDefaults: () => null, connectionDefaultSummarySentence: () => "" }));
vi.mock("./AiConnectionCredentialStep", () => ({ AiConnectionCredentialStep: () => null }));

let root: Root;
let container: HTMLDivElement;
beforeEach(() => {
  (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
  create.mockReset().mockResolvedValue({ connectionId: "c", grantId: "g" });
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});
afterEach(async () => { await act(async () => root.unmount()); container.remove(); });

const settle = () => act(async () => { await new Promise(resolve => setTimeout(resolve, 20)); });
async function render(props: Partial<Parameters<typeof AiProviderSetup>[0]> = {}) {
  await act(async () => root.render(<QueryClientProvider client={new QueryClient()}>
    <AiProviderSetup companyId="company" onCancel={vi.fn()} onComplete={vi.fn()} {...props} />
  </QueryClientProvider>));
  await settle();
}
const button = (text: string) => [...container.querySelectorAll<HTMLButtonElement>("button")].find(b => b.textContent?.startsWith(text));
const field = (label: string) => container.querySelector<HTMLInputElement>(`input[aria-label="${label}"]`)!;
async function type(label: string, value: string) {
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(field(label), value);
    field(label).dispatchEvent(new Event("input", { bubbles: true }));
  });
}

it("connects Kimi with only an API key", async () => {
  await render();
  await act(async () => button("Kimi")!.click());
  expect(field("Provider URL").value).toBe("https://api.moonshot.ai/v1");
  expect(field("Model IDs").value).toBe("kimi-k3.1-pro");
  await type("API key", "test-key");
  await act(async () => button("Connect")!.click());
  await settle();
  expect(create).toHaveBeenCalledWith("company", expect.objectContaining({
    provider: "openai", name: "Company Kimi", apiKey: "test-key",
    routing: expect.objectContaining({ kind: "gateway", protocol: "chat", baseUrl: "https://api.moonshot.ai/v1", models: [{ id: "kimi-k3.1-pro" }] }),
  }));
});

it("lists any other API without opening Advanced providers", async () => {
  await render();
  const choice = button("Any other API")!;
  expect(choice.closest("details")).toBeNull();
  await act(async () => choice.click());
  expect(field("Provider URL").value).toBe("");
});

it("offers Claude agents only providers that speak the Claude format", async () => {
  await render({ initialProtocol: "messages" });
  expect(button("NVIDIA")).toBeUndefined();
  await act(async () => button("DeepSeek")!.click());
  expect(field("Provider URL").value).toBe("https://api.deepseek.com/anthropic");
});
