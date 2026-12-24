import { EVENING_SLOTS, hasEveningSchedule } from "./schedule-overrides";

export interface DaySchedule {
  dayName: string;
  isOpen: boolean;
  slots: string[];
}

export interface ServiceOption {
  id: string;
  name: string;
  desc: string;
}

export interface AddonOption {
  id: string;
  name: string;
}

export const BOOKING_WINDOW_DAYS = 14;
export const MIN_LEAD_TIME_MINUTES = 120;

export const BOOKING_SERVICES: readonly ServiceOption[] = [
  {
    id: "skin",
    name: "Skin Fade (Seiten auf 0)",
    desc: "Messerscharfer Übergang von 0mm, präzise Konturen und Styling.",
  },
  {
    id: "taper",
    name: "Low / Mid / High Taper Fade",
    desc: "Modernster Streetwear-Cut mit weichen Koteletten- & Nackenübergängen.",
  },
  {
    id: "burst",
    name: "Burst Fade & Crop",
    desc: "Runder Fade um das Ohr, perfekt abgestimmt auf texturiertes Deckhaar.",
  },
  {
    id: "perm",
    name: "Dauerwelle / Perm Treatment",
    desc: "Struktur, Locken und langanhaltendes Volumen inkl. Schnitt & Finish.",
  },
  {
    id: "highlights",
    name: "Strähnen / Highlights",
    desc: "Sonnige Kontraste & Akzente für mehr Dimension im Haar.",
  },
];

export const BOOKING_ADDONS: readonly AddonOption[] = [
  { id: "beard", name: "Bartrasur & Razor Lineup" },
  { id: "spray", name: "Tressa Texture Spray Finish" },
];

export const OPENING_HOURS = {
  weekday: {
    label: "Montag - Freitag",
    time: "16:00 - 21:00 Uhr",
    slots: ["16:00", "17:00", "18:00", "19:00", "20:00"],
  },
  weekend: {
    label: "Samstag - Sonntag",
    time: "13:00 - 20:00 Uhr",
    slots: ["13:00", "14:00", "15:00", "16:00", "17:00", "18:00", "19:00"],
  },
};

/**
 * Prüft, ob ein String ein echtes Kalenderdatum im Format YYYY-MM-DD ist
 * (verhindert z. B. JS-Überlauf wie "2026-02-31" -> 3. März).
 */
export function isValidDateString(dateStr: unknown): dateStr is string {
  if (typeof dateStr !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return false;
  }
  const [year, month, day] = dateStr.split("-").map(Number);
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const check = new Date(Date.UTC(year, month - 1, day));
  return (
    check.getUTCFullYear() === year &&
    check.getUTCMonth() === month - 1 &&
    check.getUTCDate() === day
  );
}

/**
 * Addiert Tage sicher in UTC (keine Sommerzeit-/Winterzeit-Sprünge).
 */
export function addDaysToDateStr(dateStr: string, days: number): string {
  const [year, month, day] = dateStr.split("-").map(Number);
  const d = new Date(Date.UTC(year, month - 1, day));
  d.setUTCDate(d.getUTCDate() + days);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const dayOut = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${dayOut}`;
}

/**
 * Ermittelt das aktuelle Datum & die Minuten in deutscher Zeitzone (Europe/Berlin).
 */
export function getBerlinTime(): { todayStr: string; currentMinutes: number } {
  const now = new Date();
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Berlin",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const parts = formatter.formatToParts(now);
  const getPart = (type: string) =>
    parts.find((p) => p.type === type)?.value || "";
  const year = getPart("year");
  const month = getPart("month");
  const day = getPart("day");
  // Manche Runtimes liefern Mitternacht als "24"
  const rawHour = parseInt(getPart("hour") || "0", 10);
  const hour = rawHour === 24 ? 0 : rawHour;
  const minute = parseInt(getPart("minute") || "0", 10);

  return {
    todayStr: `${year}-${month}-${day}`,
    currentMinutes: hour * 60 + minute,
  };
}

/**
 * Prüft, ob eine Buchungssperre vom GM-Cutz-Dashboard für diesen Tag vorliegt.
 */
export function findBlockedBooking<
  T extends {
    id?: string;
    name?: string;
    service?: string;
    notes?: string;
    status?: string;
  },
>(bookings: T[]): T | undefined {
  return bookings.find(
    (b) =>
      b.status === "blocked" &&
      (b.id?.startsWith("GM-LOCK-") ||
        b.name?.includes("STUDIO GESPERRT") ||
        b.service?.toLowerCase().includes("gesperrt") ||
        b.service?.toLowerCase().includes("feierabend") ||
        (b.notes &&
          (b.notes.toLowerCase().includes("gesperrt") ||
            b.notes.toLowerCase().includes("feierabend") ||
            b.notes.toLowerCase().includes("urlaub") ||
            b.notes.toLowerCase().includes("frei"))))
  );
}

/**
 * Liefert die verfügbaren Zeitslots für ein bestimmtes Datum (YYYY-MM-DD).
 */
export function getSlotsForDate(dateStr: string): string[] {
  if (!isValidDateString(dateStr)) {
    return [];
  }

  if (hasEveningSchedule(dateStr)) {
    return [...EVENING_SLOTS];
  }

  const [year, month, day] = dateStr.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  const dayOfWeek = date.getUTCDay(); // 0 = Sonntag, ..., 6 = Samstag

  if (dayOfWeek === 0 || dayOfWeek === 6) {
    return [...OPENING_HOURS.weekend.slots];
  }
  return [...OPENING_HOURS.weekday.slots];
}

/**
 * Formatierungshilfe für deutsches Datumsformat (z. B. "Mo, 05. Okt").
 */
export function formatDisplayDate(dateStr: string): string {
  if (!isValidDateString(dateStr)) return "";
  const [year, month, day] = dateStr.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.toLocaleDateString("de-DE", {
    timeZone: "UTC",
    weekday: "short",
    day: "2-digit",
    month: "short",
  });
}
