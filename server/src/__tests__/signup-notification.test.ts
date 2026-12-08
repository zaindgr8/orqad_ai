import { describe, expect, it, vi } from "vitest";
import {
  SIGNUP_REVIEW_PATH,
  buildSignupNotificationEmail,
  notifySignup,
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
