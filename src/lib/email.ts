import nodemailer from "nodemailer";

export interface EmailPayload {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export interface EmailResult {
  sent: boolean;
  provider: "smtp" | "dev-log";
  error?: string;
}

function isSmtpConfigured(): boolean {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

export async function sendEmail(payload: EmailPayload): Promise<EmailResult> {
  if (!isSmtpConfigured()) {
    console.info(
      `[Campus Cupid Email - Dev Mode]\nTo: ${payload.to}\nSubject: ${payload.subject}\n${payload.text}\n---`
    );
    return { sent: false, provider: "dev-log" };
  }

  try {
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || "587"),
      secure: process.env.SMTP_SECURE === "true",
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    await transporter.sendMail({
      from: process.env.EMAIL_FROM || "Campus Cupid <no-reply@campuscupid.edu>",
      to: payload.to,
      subject: payload.subject,
      text: payload.text,
      html: payload.html,
    });

    return { sent: true, provider: "smtp" };
  } catch (err) {
    console.error("[Campus Cupid Email Error]", err);
    return { sent: false, provider: "smtp", error: err instanceof Error ? err.message : "Email failed" };
  }
}

export function buildEmailTemplate(title: string, body: string, ctaLabel?: string, ctaUrl?: string) {
  return `
  <div style="font-family: 'Segoe UI', Arial, sans-serif; background:#0b0616; color:#f5f3ff; padding:32px; border-radius:16px;">
    <div style="max-width:520px; margin:0 auto; background:#160c2a; border:1px solid rgba(196,181,253,0.18); border-radius:20px; padding:32px;">
      <div style="font-size:20px; font-weight:800; letter-spacing:0.5px; color:#f472b6; margin-bottom:16px;">
        Campus Cupid
      </div>
      <h1 style="font-size:22px; margin:0 0 12px 0; color:#ffffff;">${title}</h1>
      <p style="font-size:15px; line-height:1.6; color:#d8b4fe; margin:0 0 24px 0;">${body}</p>
      ${
        ctaLabel && ctaUrl
          ? `<a href="${ctaUrl}" style="display:inline-block; background:linear-gradient(135deg,#ec4899,#8b5cf6); color:#fff; text-decoration:none; padding:12px 24px; border-radius:999px; font-weight:600;">${ctaLabel}</a>`
          : ""
      }
      <p style="font-size:12px; color:#9ca3af; margin-top:28px;">Find Your Connection. · Campus Cupid Safety & Support</p>
    </div>
  </div>`;
}
