import { OTP_EXPIRY_MINUTES } from "../../shared/utils/otp";

const BREVO_API_URL = "https://api.brevo.com/v3/smtp/email";

export async function sendOtpEmail(to: { email: string; name: string }, otp: string): Promise<void> {
  const apiKey = process.env.BREVO_API_KEY;
  const fromAddress = process.env.EMAIL_FROM_ADDRESS;
  const fromName = process.env.EMAIL_FROM_NAME || "CarePulse";

  if (!apiKey || !fromAddress) {
    throw new Error(
      "Email service is not configured: set BREVO_API_KEY and EMAIL_FROM_ADDRESS in backend/.env"
    );
  }

  const res = await fetch(BREVO_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      "api-key": apiKey,
    },
    body: JSON.stringify({
      sender: { email: fromAddress, name: fromName },
      to: [{ email: to.email, name: to.name }],
      subject: "Your CarePulse verification code",
      htmlContent: `<p>Hi ${to.name},</p><p>Your CarePulse verification code is:</p><h2>${otp}</h2><p>This code expires in ${OTP_EXPIRY_MINUTES} minutes. If you didn't request this, you can ignore this email.</p>`,
    }),
  });

  if (!res.ok) {
    const detail = (await res.json().catch(() => null)) as { message?: string } | null;
    throw new Error(
      `Failed to send verification email (status ${res.status}${
        detail?.message ? `: ${detail.message}` : ""
      })`
    );
  }
}
