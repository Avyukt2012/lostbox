import type { EmailContent } from "./emails";

export interface Email extends EmailContent {
  to: string;
}

type Send = (email: Email) => Promise<void>;

interface MailEnv {
  RESEND_API_KEY?: string | undefined;
  EMAIL_FROM?: string | undefined;
  NODE_ENV?: string | undefined;
  LOSTBOX_EMAIL_CONFIRMATION?: string | undefined;
}

const RESEND_URL = "https://api.resend.com/emails";

/** True once a Resend API key is set. */
export function emailConfigured(env: MailEnv = process.env): boolean {
  return Boolean(env.RESEND_API_KEY?.trim());
}

/**
 * Email confirmation stays on unless a deployment turns it off with
 * LOSTBOX_EMAIL_CONFIRMATION=off, e.g. a public demo that has no email service.
 */
export function emailConfirmationRequired(env: MailEnv = process.env): boolean {
  return env.LOSTBOX_EMAIL_CONFIRMATION?.trim().toLowerCase() !== "off";
}

/** Password reset needs a way to deliver the link: Resend, or the terminal in development. */
export function passwordResetAvailable(env: MailEnv = process.env): boolean {
  return emailConfigured(env) || env.NODE_ENV !== "production";
}

/** In development without Resend, emails are printed in the terminal instead of sent. */
export function emailPrintedToTerminal(env: MailEnv = process.env): boolean {
  return !emailConfigured(env) && env.NODE_ENV !== "production";
}

/** Picks how emails go out: Resend when configured, otherwise the dev server's terminal. */
export function createSender(env: MailEnv, fetchImpl: typeof fetch = fetch): Send {
  const key = env.RESEND_API_KEY?.trim();
  if (key) {
    const from = env.EMAIL_FROM?.trim();
    if (!from) {
      throw new Error('EMAIL_FROM must be set along with RESEND_API_KEY, for example "Lostbox <hello@your-school.org>".');
    }
    return async (email) => {
      const response = await fetchImpl(RESEND_URL, {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          from,
          to: [email.to],
          subject: email.subject,
          text: email.text,
          html: email.html,
        }),
      });
      if (!response.ok) {
        const detail = (await response.text()).slice(0, 300);
        throw new Error(`Resend refused the email (HTTP ${response.status}): ${detail}`);
      }
    };
  }
  if (env.NODE_ENV === "production") {
    throw new Error(
      "Email isn't set up. Set RESEND_API_KEY and EMAIL_FROM so Lostbox can send verification and password reset emails.",
    );
  }
  return async (email) => {
    console.info(
      `\n── Email not sent (RESEND_API_KEY isn't set) ──\nTo: ${email.to}\nSubject: ${email.subject}\n\n${email.text}\n`,
    );
  };
}

let sender: Send | undefined;

export async function sendEmail(email: Email): Promise<void> {
  sender ??= createSender(process.env);
  await sender(email);
}
