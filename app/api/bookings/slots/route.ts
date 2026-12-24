import { NextResponse } from "next/server";
import {
  MIN_LEAD_TIME_MINUTES,
  findBlockedBooking,
  getBerlinTime,
  getSlotsForDate,
  isValidDateString,
} from "@/lib/schedule";
import { DatabaseUnavailableError, getBookingsByDate } from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(request: Request) {
  try {
    const ip = getClientIp(request);
    const limit = checkRateLimit(`slots:${ip}`, 60, 60 * 1000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Zu viele Anfragen. Bitte warte einen kurzen Moment." },
        {
          status: 429,
          headers: { "Retry-After": String(limit.retryAfterSeconds) },
        }
      );
    }

    const { searchParams } = new URL(request.url);
    const dateStr = searchParams.get("date");

    if (!isValidDateString(dateStr)) {
      return NextResponse.json(
        { error: "Ungültiges oder fehlendes Datumsformat (erwartet: YYYY-MM-DD)" },
        { status: 400 }
      );
    }

    // Verfügbare Zeitslots laut Öffnungszeiten ermitteln
    const baseSlots = getSlotsForDate(dateStr);

    // Bestehende Buchungen & Dashboard-Sperren abrufen (kein stiller Leer-Fallback bei DB-Ausfall)
    const existingBookings = await getBookingsByDate(dateStr);
    const bookedTimes = new Set(existingBookings.map((b) => b.time));

    // Prüfen, ob das Datum in der Vergangenheit liegt oder heute ist (in Berliner Zeit)
    const { todayStr, currentMinutes } = getBerlinTime();
    const isToday = dateStr === todayStr;
    const isPast = dateStr < todayStr;

    const blockedBooking = findBlockedBooking(existingBookings);
    const isDayBlocked = !!blockedBooking;
    const blockedReason = blockedBooking?.notes || "Studio an diesem Tag geschlossen";

    const slots = baseSlots.map((time) => {
      let isAvailable = !bookedTimes.has(time);

      if (isPast || isDayBlocked) {
        isAvailable = false;
      } else if (isToday) {
        const [h, m] = time.split(":").map(Number);
        const slotMinutes = h * 60 + m;
        if (slotMinutes <= currentMinutes + MIN_LEAD_TIME_MINUTES) {
          isAvailable = false;
        }
      }

      return {
        time,
        available: isAvailable,
      };
    });

    const allBooked = slots.length > 0 && slots.every((s) => !s.available);

    return NextResponse.json(
      {
        date: dateStr,
        todayStr,
        isDayBlocked,
        blockedReason: isDayBlocked ? blockedReason : null,
        allBooked,
        slots,
      },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
        },
      }
    );
  } catch (error: unknown) {
    if (error instanceof DatabaseUnavailableError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    console.error("[Slots API Error]:", error);
    return NextResponse.json(
      { error: "Fehler beim Laden der Zeitslots" },
      { status: 500 }
    );
  }
}
