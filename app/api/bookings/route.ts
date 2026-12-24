import { NextResponse } from "next/server";
import {
  BookingConflictError,
  DatabaseUnavailableError,
  createBooking,
  getBookingsByDate,
} from "@/lib/db";
import { sendBookingNotifications } from "@/lib/email";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import {
  BOOKING_ADDONS,
  BOOKING_SERVICES,
  BOOKING_WINDOW_DAYS,
  MIN_LEAD_TIME_MINUTES,
  addDaysToDateStr,
  findBlockedBooking,
  getBerlinTime,
  getSlotsForDate,
  isValidDateString,
} from "@/lib/schedule";

const EMAIL_REGEX = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+$/;
const PHONE_REGEX = /^[+0-9 ()/-]{6,30}$/;
const ALLOWED_SERVICES = new Set(BOOKING_SERVICES.map((s) => s.name));
const ALLOWED_ADDONS = new Set(BOOKING_ADDONS.map((a) => a.name));
const MAX_BOOKINGS_PER_CONTACT_PER_DAY = 2;

function hasControlChars(value: string): boolean {
  return /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(value);
}

function normalizePhoneDigits(phone: string): string {
  const digits = phone.replace(/[^0-9]/g, "");
  return digits.startsWith("0") ? "49" + digits.slice(1) : digits;
}

export async function POST(request: Request) {
  try {
    // 1. Rate-Limit gegen Slot-Spam & E-Mail-Bombing (max. 8 Buchungen / 10 Min pro IP)
    const ip = getClientIp(request);
    const limit = checkRateLimit(`book:${ip}`, 8, 10 * 60 * 1000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Zu viele Buchungsversuche. Bitte versuche es später erneut." },
        {
          status: 429,
          headers: { "Retry-After": String(limit.retryAfterSeconds) },
        }
      );
    }

    // 2. JSON sicher parsen
    let body: Record<string, unknown>;
    try {
      const parsed: unknown = await request.json();
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        return NextResponse.json({ error: "Ungültige Anfrage." }, { status: 400 });
      }
      body = parsed as Record<string, unknown>;
    } catch {
      return NextResponse.json({ error: "Ungültiges JSON-Format." }, { status: 400 });
    }

    // 3. Honeypot-Feld gegen einfache Bots
    if (typeof body.website === "string" && body.website.trim().length > 0) {
      return NextResponse.json({ error: "Buchung konnte nicht verarbeitet werden." }, { status: 400 });
    }

    // 4. DSGVO-Einwilligung prüfen
    if (body.privacyAccepted !== true) {
      return NextResponse.json(
        { error: "Bitte bestätige die Hinweise zum Datenschutz." },
        { status: 400 }
      );
    }

    const name = typeof body.name === "string" ? body.name.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const phone = typeof body.phone === "string" ? body.phone.trim() : "";
    const service = typeof body.service === "string" ? body.service.trim() : "";
    const date = typeof body.date === "string" ? body.date.trim() : "";
    const time = typeof body.time === "string" ? body.time.trim() : "";
    const notes = typeof body.notes === "string" ? body.notes.trim() : "";
    const rawAddons = Array.isArray(body.addons) ? body.addons : [];

    // 5. Feldvalidierung & Längenlimits
    if (name.length < 2 || name.length > 80 || /[\r\n]/.test(name) || hasControlChars(name)) {
      return NextResponse.json(
        { error: "Bitte gib einen gültigen Vor- und Nachnamen an (2–80 Zeichen)." },
        { status: 400 }
      );
    }

    if (
      email.length > 254 ||
      /[\r\n,\s]/.test(email) ||
      !EMAIL_REGEX.test(email)
    ) {
      return NextResponse.json(
        { error: "Bitte gib eine gültige E-Mail-Adresse an." },
        { status: 400 }
      );
    }

    const phoneDigits = phone.replace(/[^0-9]/g, "");
    if (!PHONE_REGEX.test(phone) || phoneDigits.length < 6 || phoneDigits.length > 18) {
      return NextResponse.json(
        { error: "Bitte gib eine gültige Mobilnummer / WhatsApp an." },
        { status: 400 }
      );
    }

    if (!ALLOWED_SERVICES.has(service)) {
      return NextResponse.json(
        { error: "Bitte wähle einen gültigen Service aus." },
        { status: 400 }
      );
    }

    const addons: string[] = [];
    for (const item of rawAddons) {
      if (typeof item !== "string" || !ALLOWED_ADDONS.has(item)) {
        return NextResponse.json(
          { error: "Ungültiges Extra ausgewählt." },
          { status: 400 }
        );
      }
      if (!addons.includes(item)) addons.push(item);
    }

    if (notes.length > 500 || hasControlChars(notes)) {
      return NextResponse.json(
        { error: "Die Notiz darf maximal 500 Zeichen lang sein." },
        { status: 400 }
      );
    }

    // 6. Datum, Buchungsfenster & Vorlaufzeit (Europe/Berlin)
    if (!isValidDateString(date)) {
      return NextResponse.json(
        { error: "Bitte wähle ein gültiges Wunschdatum aus." },
        { status: 400 }
      );
    }

    const { todayStr, currentMinutes } = getBerlinTime();
    const maxDateStr = addDaysToDateStr(todayStr, BOOKING_WINDOW_DAYS - 1);

    if (date < todayStr) {
      return NextResponse.json(
        { error: "Termine in der Vergangenheit können nicht gebucht werden." },
        { status: 400 }
      );
    }

    if (date > maxDateStr) {
      return NextResponse.json(
        { error: `Termine sind maximal ${BOOKING_WINDOW_DAYS} Tage im Voraus buchbar.` },
        { status: 400 }
      );
    }

    if (!getSlotsForDate(date).includes(time)) {
      return NextResponse.json(
        { error: "Dieser Zeitslot ist an diesem Tag nicht verfügbar." },
        { status: 400 }
      );
    }

    if (date === todayStr) {
      const [h, m] = time.split(":").map(Number);
      if (h * 60 + m <= currentMinutes + MIN_LEAD_TIME_MINUTES) {
        return NextResponse.json(
          { error: "Für heute ist mindestens 2 Stunden Vorlaufzeit nötig." },
          { status: 400 }
        );
      }
    }

    // 7. Tagessperre & Mehrfachbuchungs-Schutz prüfen
    const existingBookings = await getBookingsByDate(date);
    if (findBlockedBooking(existingBookings)) {
      return NextResponse.json(
        { error: "Dieser Tag ist für Online-Buchungen gesperrt." },
        { status: 409 }
      );
    }

    const normalizedPhone = normalizePhoneDigits(phone);
    const sameContactCount = existingBookings.filter(
      (b) =>
        b.status === "confirmed" &&
        (b.email.toLowerCase() === email ||
          normalizePhoneDigits(b.phone) === normalizedPhone)
    ).length;

    if (sameContactCount >= MAX_BOOKINGS_PER_CONTACT_PER_DAY) {
      return NextResponse.json(
        {
          error:
            "Du hast für diesen Tag bereits die maximale Anzahl an Online-Terminen reserviert.",
        },
        { status: 429 }
      );
    }

    // 8. Buchung speichern
    const booking = await createBooking({
      name,
      email,
      phone,
      service,
      addons,
      date,
      time,
      notes,
    });

    // 9. E-Mails versenden und ehrlichen Versandstatus zurückgeben
    let emailStatus = { customerSent: false, adminSent: false, simulated: false };
    try {
      emailStatus = await sendBookingNotifications(booking);
    } catch (mailError) {
      console.error("[Email Dispatch Error]:", mailError);
    }

    return NextResponse.json({
      success: true,
      booking,
      emailStatus,
    });
  } catch (error: unknown) {
    if (error instanceof BookingConflictError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    if (error instanceof DatabaseUnavailableError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    console.error("[Booking API Error]:", error);
    return NextResponse.json(
      { error: "Fehler bei der Buchung. Bitte versuche es erneut." },
      { status: 500 }
    );
  }
}
