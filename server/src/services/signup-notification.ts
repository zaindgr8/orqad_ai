import { logger } from "../middleware/logger.js";

/**
 * Sign-up emails: tells the operator that someone is waiting on the waitlist,
 * and sends an approved applicant their onboarding link. Sent through Resend's HTTP API. The recipients, sender and key are
 * deployment settings (environment variables), never hardcoded here.
 *
 *   RESEND_API_KEY                 Resend API key
 *   RESEND_FROM                    verified sender, for example "Orqad <hello@example.com>"
 *   PAPERCLIP_SIGNUP_NOTIFY_EMAIL  operator recipients, comma separated (not needed for approval emails)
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
  return sendEmail(config.apiKey, buildSignupNotificationEmail(applicant, config), "sign-up notification", options.fetchImpl);
}

type EmailResult = "sent" | "skipped" | "failed";

interface EmailMessage {
  from: string;
  to: string[];
  subject: string;
  text: string;
  html: string;
}

/** Never throws: the caller's work is already done, so a mail problem is only logged. */
async function sendEmail(
  apiKey: string,
  message: EmailMessage,
  label: string,
  fetchImpl: typeof fetch = fetch,
): Promise<EmailResult> {
  try {
    const response = await fetchImpl("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify(message),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      logger.warn({ status: response.status, detail: detail.slice(0, 500) }, `${label} email was rejected`);
      return "failed";
    }
    return "sent";
  } catch (error) {
    logger.warn({ err: error }, `${label} email could not be sent`);
    return "failed";
  }
}

/** The app's public address plus a path, or null when no public address is set. */
export function publicAppUrl(path: string, env: NodeJS.ProcessEnv = process.env): string | null {
  const base = env.PAPERCLIP_PUBLIC_URL?.trim().replace(/\/+$/, "");
  return base ? `${base}${path}` : null;
}

export function buildApprovalEmail(applicant: { name?: string | null; email: string }, onboardingUrl: string, from: string): EmailMessage {
  const greeting = applicant.name?.trim() ? `Hi ${applicant.name.trim()},` : "Hi,";
  return {
    from,
    to: [applicant.email],
    subject: "You're in: set up your Orqad squad",
    text: [
      greeting,
      "Your Orqad account is approved.",
      `Set up your squad here: ${onboardingUrl}`,
      "Sign in with the email and password you signed up with.",
    ].join("\n\n"),
    html: [
      `<p>${escapeHtml(greeting)}</p>`,
      "<p>Your Orqad account is approved.</p>",
      `<p><a href="${escapeHtml(onboardingUrl)}">Set up your squad</a></p>`,
      "<p>Sign in with the email and password you signed up with.</p>",
    ].join(""),
  };
}

/** Sends an approved applicant their onboarding link. "skipped" means email is not set up. */
export async function notifySignupApproved(
  applicant: { name?: string | null; email: string },
  onboardingUrl: string | null,
  options: { env?: NodeJS.ProcessEnv; fetchImpl?: typeof fetch } = {},
): Promise<EmailResult> {
  const env = options.env ?? process.env;
  const apiKey = env.RESEND_API_KEY?.trim();
  const from = env.RESEND_FROM?.trim();
  if (!apiKey || !from || !onboardingUrl) return "skipped";
  return sendEmail(apiKey, buildApprovalEmail(applicant, onboardingUrl, from), "sign-up approval", options.fetchImpl);
}
