import { describe, expect, it, vi } from "vitest";
import {
  SIGNUP_REVIEW_PATH,
  buildSignupNotificationEmail,
  notifySignup,
  notifySignupApproved,
  publicAppUrl,
  readSignupNotificationConfig,
} from "../services/signup-notification.js";

const env = {
  RESEND_API_KEY: "re_test",
  RESEND_FROM: "Orqad <hello@example.com>",
  PAPERCLIP_SIGNUP_NOTIFY_EMAIL: "ops@example.com, owner@example.com",
  PAPERCLIP_PUBLIC_URL: "https://app.example.com/",
} as NodeJS.ProcessEnv;

describe("sign-up notification", () => {
  it("is off until the key, sender and recipient are all set", () => {
    expect(readSignupNotificationConfig({} as NodeJS.ProcessEnv)).toBeNull();
    expect(readSignupNotificationConfig({ ...env, RESEND_FROM: "" })).toBeNull();
    expect(readSignupNotificationConfig(env)).toEqual({
      apiKey: "re_test",
      from: "Orqad <hello@example.com>",
      to: ["ops@example.com", "owner@example.com"],
      publicUrl: "https://app.example.com",
    });
  });

  it("names the applicant, links to the review page and escapes HTML", () => {
    const message = buildSignupNotificationEmail(
      { name: "Ada <b>", email: "ada@example.com" },
      readSignupNotificationConfig(env)!,
    );
    expect(message.subject).toBe("New Orqad sign-up: Ada <b>");
    expect(message.text).toContain("ada@example.com");
    expect(message.text).toContain(`https://app.example.com${SIGNUP_REVIEW_PATH}`);
    expect(message.html).not.toContain("<b>");
  });

  it("posts to Resend and never throws when sending fails", async () => {
    const ok = vi.fn().mockResolvedValue(new Response("{}", { status: 200 }));
    await expect(notifySignup({ email: "a@example.com" }, { env, fetchImpl: ok })).resolves.toBe("sent");
    const [url, init] = ok.mock.calls[0]!;
    expect(url).toBe("https://api.resend.com/emails");
    expect((init as RequestInit).headers).toMatchObject({ Authorization: "Bearer re_test" });
    expect(JSON.parse((init as RequestInit).body as string).to).toEqual(["ops@example.com", "owner@example.com"]);

    const broken = vi.fn().mockRejectedValue(new Error("network down"));
    await expect(notifySignup({ email: "a@example.com" }, { env, fetchImpl: broken })).resolves.toBe("failed");
    await expect(notifySignup({ email: "a@example.com" }, { env: {} as NodeJS.ProcessEnv })).resolves.toBe("skipped");
  });
});

describe("approval email", () => {
  const applicant = { name: "Ada <b>", email: "ada@example.com" };
  const url = publicAppUrl("/ADA/onboarding", env);

  it("sends the applicant their onboarding link, with no operator address needed", async () => {
    const fetchImpl = vi.fn(async () => new Response("{}", { status: 200 }));
    const result = await notifySignupApproved(applicant, url, {
      env: { ...env, PAPERCLIP_SIGNUP_NOTIFY_EMAIL: "" },
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    expect(result).toBe("sent");
    const [, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    const message = JSON.parse(String(init.body));
    expect(message.to).toEqual(["ada@example.com"]);
    expect(message.text).toContain("https://app.example.com/ADA/onboarding");
    expect(message.html).not.toContain("<b>");
  });

  it("reports skipped without email settings and failed when Resend refuses", async () => {
    expect(await notifySignupApproved(applicant, url, { env: {} as NodeJS.ProcessEnv })).toBe("skipped");
    expect(await notifySignupApproved(applicant, null, { env })).toBe("skipped");
    const refuse = (async () => new Response("no", { status: 403 })) as unknown as typeof fetch;
    expect(await notifySignupApproved(applicant, url, { env, fetchImpl: refuse })).toBe("failed");
  });
});
