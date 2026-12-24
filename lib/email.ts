import nodemailer from "nodemailer";
import type { BookingRecord } from "./db";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r\n|\r|\n/g, "\\n");
}

function stripHeaderControls(value: string): string {
  return value.replace(/[\r\n]+/g, " ").trim();
}

function sanitizeFilenameSegment(value: string): string {
  return value.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 40) || "termin";
}

function sanitizeTelHref(phone: string): string {
  const cleaned = phone.replace(/[^0-9+]/g, "");
  return cleaned.startsWith("+")
    ? "+" + cleaned.slice(1).replace(/\+/g, "")
    : cleaned.replace(/\+/g, "");
}

function formatUtcStamp(d: Date): string {
  const pad = (n: number) => n.toString().padStart(2, "0");
  return (
    `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}` +
    `T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`
  );
}

/**
 * Erstellt den Dateiinhalt einer RFC-5545-konformen iCalendar (.ics) Datei
 * mit Europe/Berlin Zeitzone und korrektem UTC DTSTAMP.
 */
export function generateIcsContent(booking: BookingRecord): string {
  const [year, month, day] = booking.date.split("-").map(Number);
  const [hours, minutes] = booking.time.split(":").map(Number);

  const pad = (n: number) => n.toString().padStart(2, "0");
  const startUtc = new Date(Date.UTC(year, month - 1, day, hours, minutes));
  const endUtc = new Date(startUtc.getTime() + 60 * 60 * 1000);

  const formatWallTime = (d: Date) =>
    `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}00`;

  const dtStart = formatWallTime(startUtc);
  const dtEnd = formatWallTime(endUtc);
  const dtStamp = formatUtcStamp(new Date());

  const addonsText = booking.addons.length > 0 ? booking.addons.join(", ") : "Keine";
  const summary = escapeIcsText(`GM-CUTZ Termin: ${booking.service}`);
  const description = escapeIcsText(
    `Exklusiver 1-on-1 Termin im GM-CUTZ Private Barber Studio.\nService: ${booking.service}\nExtras: ${addonsText}\nBuchungs-ID: ${booking.id}\n\nBitte ca. 5 Minuten vor dem Termin eintreffen.`
  );
  const location = escapeIcsText("GM-CUTZ Private Barber Studio");
  const safeId = sanitizeFilenameSegment(booking.id);

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//GM-CUTZ//Terminbuchung//DE",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VTIMEZONE",
    "TZID:Europe/Berlin",
    "X-LIC-LOCATION:Europe/Berlin",
    "BEGIN:DAYLIGHT",
    "TZOFFSETFROM:+0100",
    "TZOFFSETTO:+0200",
    "TZNAME:CEST",
    "DTSTART:19700329T020000",
    "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU",
    "END:DAYLIGHT",
    "BEGIN:STANDARD",
    "TZOFFSETFROM:+0200",
    "TZOFFSETTO:+0100",
    "TZNAME:CET",
    "DTSTART:19701025T030000",
    "RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU",
    "END:STANDARD",
    "END:VTIMEZONE",
    "BEGIN:VEVENT",
    `UID:${safeId}@gmcutz.local`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART;TZID=Europe/Berlin:${dtStart}`,
    `DTEND;TZID=Europe/Berlin:${dtEnd}`,
    `SUMMARY:${summary}`,
    `DESCRIPTION:${description}`,
    `LOCATION:${location}`,
    "STATUS:CONFIRMED",
    "TRANSP:OPAQUE",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}

export interface EmailDispatchResult {
  customerSent: boolean;
  adminSent: boolean;
  simulated: boolean;
}

/**
 * Versendet Bestätigungs-Mails an den Kunden und an Gio.
 * Gibt den tatsächlichen Versandstatus zurück.
 */
export async function sendBookingNotifications(
  booking: BookingRecord
): Promise<EmailDispatchResult> {
  const gmailUser = process.env.GMAIL_USER || "gmcutzz774@gmail.com";
  const gmailPass = process.env.GMAIL_APP_PASSWORD;
  const adminEmail = process.env.NOTIFICATION_EMAIL || "gmcutzz774@gmail.com";

  // Saubere Telefonnummer für WhatsApp-Link (z. B. 0176... -> 49176...)
  let cleanPhone = booking.phone.replace(/[^0-9]/g, "");
  if (cleanPhone.startsWith("0")) {
    cleanPhone = "49" + cleanPhone.substring(1);
  }
  const whatsappUrl = `https://wa.me/${cleanPhone}`;
  const safeTelHref = sanitizeTelHref(booking.phone);
  const safeFileId = sanitizeFilenameSegment(booking.id);

  // Escaped Werte für HTML-Templates
  const hName = escapeHtml(booking.name);
  const hId = escapeHtml(booking.id);
  const hDate = escapeHtml(booking.date);
  const hTime = escapeHtml(booking.time);
  const hService = escapeHtml(booking.service);
  const hAddons = escapeHtml(booking.addons.join(", "));
  const hEmail = escapeHtml(booking.email);
  const hPhone = escapeHtml(booking.phone);
  const hNotes = booking.notes ? escapeHtml(booking.notes).replace(/\r?\n/g, "<br>") : "";
  const hGmailUser = escapeHtml(gmailUser);
  const hWhatsappUrl = escapeHtml(whatsappUrl);
  const hTelHref = escapeHtml(safeTelHref);

  const subjectName = stripHeaderControls(booking.name);
  const icsData = generateIcsContent(booking);

  // Falls noch kein App-Passwort hinterlegt ist, simulieren wir den Versand (nur lokal)
  if (!gmailPass) {
    console.log("--------------------------------------------------");
    console.log("[EMAIL SIMULATION - GMAIL_APP_PASSWORD fehlt]");
    console.log(`An Kunde: ${booking.email}`);
    console.log(`An Gio: ${adminEmail}`);
    console.log(`Termin: ${booking.date} um ${booking.time} Uhr`);
    console.log("--------------------------------------------------");
    return { customerSent: false, adminSent: false, simulated: true };
  }

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: gmailUser,
      pass: gmailPass,
    },
  });

  // Text-Fassung für den Kunden
  const customerText = `Hallo ${booking.name},

dein Termin im GM-CUTZ Private Studio ist verbindlich bestätigt!

ÜBERSICHT:
- Buchungs-ID: ${booking.id}
- Datum: ${booking.date}
- Uhrzeit: ${booking.time} Uhr
- Gewählter Service: ${booking.service}
${booking.addons.length > 0 ? `- Extras: ${booking.addons.join(", ")}\n` : ""}- Ort: GM-CUTZ Private Barber Studio

HINWEISE:
- Bitte sei ca. 5 Minuten vor deinem Termin da.
- Im Anhang findest du deinen Kalendereintrag (.ics) für dein Smartphone.

Bei Fragen oder Verspätungen:
E-Mail: ${gmailUser}

Viele Grüße,
Gio | GM-CUTZ`;

  // HTML für den Kunden (alle Nutzerdaten escaped)
  const customerHtml = `<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="utf-8">
  <title>Terminbestätigung GM-CUTZ</title>
</head>
<body style="margin: 0; padding: 20px; background-color: #0c0c0e; font-family: -apple-system, BlinkMacSystemFont, Arial, sans-serif; color: #f5f5f7;">
  <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" style="max-width: 580px; background-color: #17171c; border-radius: 12px; border: 1px solid #2a2a34; padding: 32px 24px; text-align: left;">
          <tr>
            <td align="center" style="padding-bottom: 24px; border-bottom: 1px solid #2a2a34;">
              <div style="display: inline-block; background-color: #e8ba84; color: #0c0c0e; font-weight: 900; font-size: 18px; padding: 6px 12px; border-radius: 6px; letter-spacing: 2px;">GM</div>
              <h1 style="color: #e8ba84; font-size: 20px; margin: 12px 0 4px 0; letter-spacing: 1px; text-transform: uppercase;">Terminbestätigung</h1>
              <p style="color: #8e8d98; font-size: 12px; margin: 0; letter-spacing: 0.5px;">GM-CUTZ PRIVATE BARBER STUDIO · 1-ON-1 SESSION</p>
            </td>
          </tr>

          <tr>
            <td style="padding-top: 24px;">
              <p style="font-size: 15px; margin: 0 0 8px 0; color: #ffffff;">Hallo <strong>${hName}</strong>,</p>
              <p style="font-size: 14px; margin: 0 0 20px 0; color: #d0d0d8; line-height: 1.5;">
                dein exklusiver 1-on-1 Termin im Studio ist verbindlich für dich reserviert.
              </p>

              <table role="presentation" width="100%" style="background-color: #0c0c0e; border: 1px solid #2a2a34; border-radius: 8px; padding: 16px; margin-bottom: 20px;">
                <tr>
                  <td style="padding: 6px 0; font-size: 13px; color: #8e8d98;">Buchungs-ID:</td>
                  <td align="right" style="padding: 6px 0; font-size: 13px; font-weight: bold; color: #e8ba84; font-family: monospace;">${hId}</td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; font-size: 13px; color: #8e8d98;">Datum:</td>
                  <td align="right" style="padding: 6px 0; font-size: 13px; font-weight: bold; color: #ffffff;">${hDate}</td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; font-size: 13px; color: #8e8d98;">Uhrzeit:</td>
                  <td align="right" style="padding: 6px 0; font-size: 13px; font-weight: bold; color: #e8ba84;">${hTime} Uhr</td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; font-size: 13px; color: #8e8d98;">Service:</td>
                  <td align="right" style="padding: 6px 0; font-size: 13px; font-weight: bold; color: #ffffff;">${hService}</td>
                </tr>
                ${
                  booking.addons.length > 0
                    ? `<tr><td style="padding: 6px 0; font-size: 13px; color: #8e8d98;">Extras:</td><td align="right" style="padding: 6px 0; font-size: 13px; color: #ffffff;">${hAddons}</td></tr>`
                    : ""
                }
              </table>

              <table role="presentation" width="100%" style="border-left: 3px solid #e8ba84; background-color: #1f1f26; border-radius: 0 6px 6px 0; padding: 12px 16px; margin-bottom: 24px;">
                <tr>
                  <td>
                    <p style="margin: 0 0 4px 0; font-size: 13px; font-weight: bold; color: #e8ba84;">Wichtige Hinweise:</p>
                    <p style="margin: 0; font-size: 12px; color: #b0b0b8; line-height: 1.5;">
                      • Bitte sei ca. 5 Minuten vor deinem Slot da.<br>
                      • Der Kalendereintrag (.ics) ist im Anhang – tippe ihn an, um den Termin direkt in deinen Kalender zu speichern.<br>
                      • Vor Ort Barzahlung &amp; PayPal möglich.
                    </p>
                  </td>
                </tr>
              </table>

              <p style="font-size: 12px; color: #70707a; margin: 24px 0 0 0; text-align: center; line-height: 1.6; border-top: 1px solid #2a2a34; padding-top: 20px;">
                GM-CUTZ Private Barber Studio<br>
                E-Mail: <a href="mailto:${hGmailUser}" style="color: #e8ba84; text-decoration: none;">${hGmailUser}</a>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  // Text für Gio
  const adminText = `Neuer Termin gebucht!

Kunde: ${booking.name}
Datum: ${booking.date} um ${booking.time} Uhr
Service: ${booking.service}
Extras: ${booking.addons.join(", ") || "Keine"}
E-Mail: ${booking.email}
Telefon: ${booking.phone}
WhatsApp Direktchat: ${whatsappUrl}
Notiz: ${booking.notes || "Keine"}`;

  // HTML für Gio (alle Nutzerdaten escaped)
  const adminHtml = `<!DOCTYPE html>
<html lang="de">
<head><meta charset="utf-8"></head>
<body style="font-family: Arial, sans-serif; background-color: #0c0c0e; color: #ffffff; padding: 20px;">
  <div style="max-width: 550px; margin: 0 auto; background: #17171c; border: 1px solid #e8ba84; border-radius: 10px; padding: 24px;">
    <h2 style="color: #e8ba84; margin-top: 0;">Neuer Termin gebucht!</h2>
    <p style="font-size: 14px;">Folgender Kunde hat gebucht:</p>
    <table style="width: 100%; font-size: 14px; margin: 15px 0;">
      <tr><td style="color: #888; padding: 4px 0;">Name:</td><td style="font-weight: bold;">${hName}</td></tr>
      <tr><td style="color: #888; padding: 4px 0;">Datum/Zeit:</td><td style="color: #e8ba84; font-weight: bold;">${hDate} um ${hTime} Uhr</td></tr>
      <tr><td style="color: #888; padding: 4px 0;">Service:</td><td>${hService}</td></tr>
      <tr><td style="color: #888; padding: 4px 0;">Extras:</td><td>${booking.addons.length > 0 ? hAddons : "Keine"}</td></tr>
      <tr><td style="color: #888; padding: 4px 0;">E-Mail:</td><td><a href="mailto:${hEmail}" style="color: #e8ba84;">${hEmail}</a></td></tr>
      <tr><td style="color: #888; padding: 4px 0;">Telefon:</td><td><a href="tel:${hTelHref}" style="color: #e8ba84;">${hPhone}</a></td></tr>
      ${hNotes ? `<tr><td style="color: #888; padding: 4px 0;">Notiz:</td><td>${hNotes}</td></tr>` : ""}
    </table>
    <div style="text-align: center; margin-top: 25px;">
      <a href="${hWhatsappUrl}" target="_blank" rel="noopener noreferrer" style="display: inline-block; background-color: #25D366; color: #ffffff; text-decoration: none; padding: 12px 20px; border-radius: 6px; font-weight: bold; font-size: 13px;">
        WhatsApp Chat mit ${hName} öffnen
      </a>
    </div>
  </div>
</body>
</html>`;

  let customerSent = false;
  let adminSent = false;

  // 1. Mail an den Kunden
  try {
    const custRes = await transporter.sendMail({
      from: `"GM-CUTZ" <${gmailUser}>`,
      replyTo: gmailUser,
      to: booking.email,
      subject: `Terminbestätigung: GM-CUTZ Studio (${booking.date}, ${booking.time} Uhr)`,
      text: customerText,
      html: customerHtml,
      attachments: [
        {
          filename: `termin-${safeFileId}.ics`,
          content: icsData,
          contentType: "text/calendar; charset=utf-8",
        },
      ],
    });
    customerSent = true;
    console.log(`[Email Success] Customer mail sent to ${booking.email} (MessageId: ${custRes.messageId})`);
  } catch (err) {
    console.error(`[Email Error] Failed to send customer mail to ${booking.email}:`, err);
  }

  // 2. Mail an Gio / Friseur
  try {
    const adminRes = await transporter.sendMail({
      from: `"GM-CUTZ Buchungssystem" <${gmailUser}>`,
      replyTo: booking.email,
      to: adminEmail,
      subject: `Neuer Termin: ${subjectName} (${booking.date}, ${booking.time} Uhr)`,
      text: adminText,
      html: adminHtml,
      attachments: [
        {
          filename: `termin-${safeFileId}-${booking.date}.ics`,
          content: icsData,
          contentType: "text/calendar; charset=utf-8",
        },
      ],
    });
    adminSent = true;
    console.log(`[Email Success] Admin mail sent to ${adminEmail} (MessageId: ${adminRes.messageId})`);
  } catch (err) {
    console.error(`[Email Error] Failed to send admin mail to ${adminEmail}:`, err);
  }

  return { customerSent, adminSent, simulated: false };
}
