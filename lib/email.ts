import "server-only";
import { Resend } from "resend";

// Sends email through Resend. Without RESEND_API_KEY nothing is sent,
// and a failed email never stops the action that triggered it.
// Note: Resend's test sender (onboarding@resend.dev) can only send to the
// email address of the Resend account until you verify your own domain.
const FROM = process.env.EMAIL_FROM ?? "Stroll Hub <onboarding@resend.dev>";

export async function sendEmail(to: string, subject: string, html: string) {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.info(`[email] RESEND_API_KEY missing, skipped "${subject}" to ${to}`);
    return false;
  }
  try {
    const { error } = await new Resend(key).emails.send({ from: FROM, to, subject, html });
    if (error) {
      console.error("[email] Resend error:", error.message);
      return false;
    }
    return true;
  } catch (error) {
    console.error("[email] Could not send:", error);
    return false;
  }
}

// Simple, readable HTML that works in every mail client.
function layout(title: string, body: string) {
  return `<!doctype html>
<html><body style="margin:0;padding:24px;background:#f3f5f7;font-family:Arial,Helvetica,sans-serif;color:#1d2433">
  <div style="max-width:520px;margin:0 auto;background:#ffffff;border:1px solid #d9dee5;border-radius:8px;padding:28px">
    <p style="margin:0 0 20px;font-size:22px;font-weight:bold">stroll<span style="color:#0f7b5f">.</span></p>
    <h1 style="margin:0 0 12px;font-size:20px">${title}</h1>
    ${body}
    <p style="margin:28px 0 0;font-size:13px;color:#5b6475">Stroll Gaming Association</p>
  </div>
</body></html>`;
}

const escape = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export function welcomeEmail(name: string, siteUrl: string) {
  return layout(
    `Welcome to Stroll, ${escape(name.split(" ")[0])}!`,
    `<p style="line-height:1.6">Your account is ready. You can now sign up for events and see who else is going.</p>
     <p style="line-height:1.6">To book rooms, pay the membership fee (300 kr per year) on your membership page.</p>
     <p style="margin:24px 0"><a href="${siteUrl}/membership" style="background:#0f7b5f;color:#ffffff;padding:10px 18px;border-radius:6px;text-decoration:none;font-weight:bold">Go to membership</a></p>`,
  );
}

export function receiptEmail(name: string, amount: string, paidUntil: string, siteUrl: string) {
  return layout(
    "Thanks for your payment",
    `<p style="line-height:1.6">Hi ${escape(name.split(" ")[0])}, we have received your membership fee.</p>
     <table style="width:100%;border-collapse:collapse;margin:16px 0;font-size:15px">
       <tr><td style="padding:6px 0;color:#5b6475">Amount</td><td style="padding:6px 0;text-align:right">${amount}</td></tr>
       <tr><td style="padding:6px 0;color:#5b6475">Membership valid until</td><td style="padding:6px 0;text-align:right">${paidUntil}</td></tr>
     </table>
     <p style="line-height:1.6">You can now book rooms.</p>
     <p style="margin:24px 0"><a href="${siteUrl}/rooms" style="background:#0f7b5f;color:#ffffff;padding:10px 18px;border-radius:6px;text-decoration:none;font-weight:bold">Book a room</a></p>`,
  );
}

export function resetPasswordEmail(name: string, link: string, minutes: number) {
  return layout(
    "Reset your password",
    `<p style="line-height:1.6">Hi ${escape(name.split(" ")[0])}, someone (hopefully you) asked to reset the password for your Stroll account.</p>
     <p style="margin:24px 0"><a href="${link}" style="background:#0f7b5f;color:#ffffff;padding:10px 18px;border-radius:6px;text-decoration:none;font-weight:bold">Choose a new password</a></p>
     <p style="line-height:1.6;color:#5b6475;font-size:14px">The link works for ${minutes} minutes and only once. If you didn't ask for this, you can ignore this email. Your password stays the same.</p>`,
  );
}
