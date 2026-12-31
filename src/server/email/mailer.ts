import { Resend } from "resend";
import type { Locale } from "@/types/schemas";

export interface NotificationPayload {
  to: string;
  subject: string;
  html: string;
  text: string;
  locale: Locale;
  channel?: "email" | "whatsapp";
}

export interface NotificationChannel {
  name: string;
  send(payload: NotificationPayload): Promise<{ delivered: boolean; mode: string }>;
}

class EmailChannel implements NotificationChannel {
  name = "email";

  async send(payload: NotificationPayload): Promise<{ delivered: boolean; mode: string }> {
    const apiKey = process.env.RESEND_API_KEY;
    const from = process.env.EMAIL_FROM || "TravelLab <noreply@travellab.id>";

    if (!apiKey) {
      // Zero-config local mode: log cleanly to server console
      console.log(
        `[TravelLab Email Console] To: ${payload.to} | Subject: ${payload.subject}\n${payload.text}\n---`,
      );
      return { delivered: true, mode: "console" };
    }

    const resend = new Resend(apiKey);
    await resend.emails.send({
      from,
      to: payload.to,
      subject: payload.subject,
      html: payload.html,
      text: payload.text,
    });
    return { delivered: true, mode: "resend" };
  }
}

class WhatsAppPlaceholderChannel implements NotificationChannel {
  name = "whatsapp";

  async send(payload: NotificationPayload): Promise<{ delivered: boolean; mode: string }> {
    console.log(`[TravelLab WhatsApp Queue] To: ${payload.to} | ${payload.text}`);
    return { delivered: true, mode: "whatsapp_log" };
  }
}

const emailChannel = new EmailChannel();
const whatsappChannel = new WhatsAppPlaceholderChannel();

export async function sendNotification(payload: NotificationPayload) {
  if (payload.channel === "whatsapp") {
    return whatsappChannel.send(payload);
  }
  return emailChannel.send(payload);
}

export function renderEmailLayout(params: {
  title: string;
  greeting: string;
  bodyHtml: string;
  ctaLabel?: string;
  ctaUrl?: string;
  locale: Locale;
}): string {
  const footerNote =
    params.locale === "en"
      ? "PT TravelLab Wisata Nusantara | Licensed Umrah & Hajj Agency (PPIU / PIHK)"
      : "PT TravelLab Wisata Nusantara | Penyelenggara Resmi Umroh & Haji (PPIU / PIHK)";

  const ctaBlock =
    params.ctaLabel && params.ctaUrl
      ? `<p style="margin:24px 0;"><a href="${params.ctaUrl}" style="display:inline-block;background:#C8952A;color:#FFFFFF;text-decoration:none;padding:12px 24px;border-radius:10px;font-weight:600;">${params.ctaLabel}</a></p>`
      : "";

  return `<!DOCTYPE html>
<html>
<body style="font-family:Plus Jakarta Sans,Arial,sans-serif;background:#F7F8FC;margin:0;padding:24px;color:#1A1A2E;">
  <div style="max-width:600px;margin:0 auto;background:#FFFFFF;border-radius:16px;overflow:hidden;border:1px solid #DDE3EF;">
    <div style="background:#1D2D4A;padding:24px;color:#FFFFFF;">
      <div style="font-size:20px;font-weight:700;color:#E8B44A;">TravelLab</div>
      <div style="font-size:18px;font-weight:600;margin-top:8px;">${params.title}</div>
    </div>
    <div style="padding:24px;line-height:1.6;">
      <p>${params.greeting}</p>
      ${params.bodyHtml}
      ${ctaBlock}
    </div>
    <div style="background:#F0F2F7;padding:16px 24px;font-size:12px;color:#64748B;">
      ${footerNote}
    </div>
  </div>
</body>
</html>`;
}
