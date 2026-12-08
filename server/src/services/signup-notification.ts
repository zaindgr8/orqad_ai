import { logger } from "../middleware/logger.js";

/**
 * Tells the operator by email that someone signed up and is waiting on the
 * waitlist. Sent through Resend's HTTP API. The recipients, sender and key are
 * deployment settings (environment variables), never hardcoded here.
 *
 *   RESEND_API_KEY                 Resend API key
 *   RESEND_FROM                    verified sender, for example "Orqad <hello@example.com>"
 *   PAPERCLIP_SIGNUP_NOTIFY_EMAIL  one or more recipients, comma separated
 */

export const SIGNUP_REVIEW_PATH = "/company/settings/instance/access";

export interface SignupNotificationConfig {
  apiKey: string;
  from: string;
  to: string[];
  publicUrl: string | null;
}

export interface SignupApplicant {
  name?: string | null;
  email?: string | null;
}

export function readSignupNotificationConfig(env: NodeJS.ProcessEnv = process.env): SignupNotificationConfig | null {
  const apiKey = env.RESEND_API_KEY?.trim();
  const from = env.RESEND_FROM?.trim();
  const to = (env.PAPERCLIP_SIGNUP_NOTIFY_EMAIL ?? "")
    .split(",")
    .map((address) => address.trim())
    .filter(Boolean);
  if (!apiKey || !from || to.length === 0) return null;
  const publicUrl = env.PAPERCLIP_PUBLIC_URL?.trim().replace(/\/+$/, "") || null;
  return { apiKey, from, to, publicUrl };
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);
}

export function buildSignupNotificationEmail(applicant: SignupApplicant, config: SignupNotificationConfig) {
  const email = applicant.email?.trim() || "unknown email";
  const name = applicant.name?.trim() || email;
  const reviewUrl = config.publicUrl ? `${config.publicUrl}${SIGNUP_REVIEW_PATH}` : null;
  const lines = [
    `${name} (${email}) signed up for Orqad and is waiting on the waitlist.`,
    reviewUrl ? `Approve or decline the application here: ${reviewUrl}` : "Approve or decline it under Settings → Access.",
  ];
  const html = [
    `<p><strong>${escapeHtml(name)}</strong> (${escapeHtml(email)}) signed up for Orqad and is waiting on the waitlist.</p>`,
    reviewUrl
      ? `<p><a href="${escapeHtml(reviewUrl)}">Review the application</a></p>`
      : "<p>Approve or decline it under Settings → Access.</p>",
  ].join("");
  return {
    from: config.from,
    to: config.to,
    subject: `New Orqad sign-up: ${name}`,
    text: lines.join("\n\n"),
    html,
  };
}

/**
 * Sends the notification. Never throws: a mail problem must not stop anyone
 * from signing up, so failures are only logged.
 */
export async function notifySignup(
  applicant: SignupApplicant,
  options: { env?: NodeJS.ProcessEnv; fetchImpl?: typeof fetch } = {},
): Promise<"sent" | "skipped" | "failed"> {
  const config = readSignupNotificationConfig(options.env);
  if (!config) {
    logger.warn(
      { email: applicant.email },
      "new sign-up on the waitlist, but no notification email was sent: set RESEND_API_KEY, RESEND_FROM and PAPERCLIP_SIGNUP_NOTIFY_EMAIL",
    );
    return "skipped";
  }
  try {
    const response = await (options.fetchImpl ?? fetch)("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${config.apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify(buildSignupNotificationEmail(applicant, config)),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      logger.warn({ status: response.status, detail: detail.slice(0, 500) }, "sign-up notification email was rejected");
      return "failed";
    }
    return "sent";
  } catch (error) {
    logger.warn({ err: error }, "sign-up notification email could not be sent");
    return "failed";
  }
}
