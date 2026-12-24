import crypto from "crypto";
import { neon, type NeonQueryFunction } from "@neondatabase/serverless";
import fs from "fs/promises";
import path from "path";

export interface BookingRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  service: string;
  addons: string[];
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  notes?: string;
  status: "confirmed" | "cancelled" | "blocked";
  createdAt: string;
}

export class BookingConflictError extends Error {
  constructor(message = "Dieser Zeitslot ist leider bereits vergeben.") {
    super(message);
    this.name = "BookingConflictError";
  }
}

export class DatabaseUnavailableError extends Error {
  constructor(
    message = "Die Datenbank ist vorübergehend nicht erreichbar. Bitte versuche es gleich erneut."
  ) {
    super(message);
    this.name = "DatabaseUnavailableError";
  }
}

const LOCAL_STORAGE_FILE = path.join(process.cwd(), "data", "bookings.json");

// Erzeugt eine eindeutige, kryptografisch zufällige Buchungs-ID (z. B. GM-A1B2C3D4)
function generateBookingId(): string {
  return "GM-" + crypto.randomBytes(4).toString("hex").toUpperCase();
}

// Hilfsfunktion: Stellt sicher, dass die lokale JSON-Datei existiert (nur für lokale Entwicklung ohne DATABASE_URL)
async function ensureLocalFile(): Promise<BookingRecord[]> {
  try {
    const content = await fs.readFile(LOCAL_STORAGE_FILE, "utf-8");
    const parsed = JSON.parse(content);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    const dir = path.dirname(LOCAL_STORAGE_FILE);
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(LOCAL_STORAGE_FILE, JSON.stringify([], null, 2), "utf-8");
    return [];
  }
}

// Initialisiert die Neon-Datenbanktabelle & einen partiellen Unique-Index gegen Doppelbuchungen
let isTableInitialized = false;
async function initNeonTable(sql: NeonQueryFunction<false, false>) {
  if (isTableInitialized) return;
  await sql`
    CREATE TABLE IF NOT EXISTS bookings (
      id VARCHAR(64) PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      email VARCHAR(255) NOT NULL,
      phone VARCHAR(64) NOT NULL,
      service VARCHAR(255) NOT NULL,
      addons TEXT NOT NULL,
      date VARCHAR(32) NOT NULL,
      time VARCHAR(32) NOT NULL,
      notes TEXT,
      status VARCHAR(32) DEFAULT 'confirmed',
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `;
  try {
    await sql`
      CREATE UNIQUE INDEX IF NOT EXISTS bookings_date_time_active_idx
      ON bookings (date, time)
      WHERE status != 'cancelled';
    `;
  } catch (indexErr) {
    // Falls bereits Altdaten mit doppeltem Slot existieren, Buchungssystem nicht komplett blockieren
    console.warn("[Database] Could not ensure unique index bookings_date_time_active_idx:", indexErr);
  }
  isTableInitialized = true;
}

function parseAddons(raw: unknown): string[] {
  if (Array.isArray(raw)) return raw.filter((v): v is string => typeof v === "string");
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw || "[]");
      return Array.isArray(parsed)
        ? parsed.filter((v): v is string => typeof v === "string")
        : [];
    } catch {
      return [];
    }
  }
  return [];
}

/**
 * Holt alle nicht-stornierten Buchungen (inkl. Sperren) für ein bestimmtes Datum (YYYY-MM-DD).
 * Wenn DATABASE_URL gesetzt ist, erfolgt KEIN stiller Fallback auf lokale JSON-Daten.
 */
export async function getBookingsByDate(dateStr: string): Promise<BookingRecord[]> {
  const dbUrl = process.env.DATABASE_URL;

  if (dbUrl) {
    try {
      const sql = neon(dbUrl);
      await initNeonTable(sql);
      const rows = (await sql`
        SELECT id, name, email, phone, service, addons, date, time, notes, status, created_at
        FROM bookings
        WHERE date = ${dateStr} AND status != 'cancelled'
      `) as Record<string, unknown>[];

      return rows.map((row) => ({
        id: String(row.id ?? ""),
        name: String(row.name ?? ""),
        email: String(row.email ?? ""),
        phone: String(row.phone ?? ""),
        service: String(row.service ?? ""),
        addons: parseAddons(row.addons),
        date: String(row.date ?? ""),
        time: String(row.time ?? ""),
        notes: typeof row.notes === "string" ? row.notes : "",
        status: (row.status as BookingRecord["status"]) || "confirmed",
        createdAt: row.created_at
          ? new Date(String(row.created_at)).toISOString()
          : new Date().toISOString(),
      }));
    } catch (error) {
      console.error("[Database] Neon Query Error:", error);
      throw new DatabaseUnavailableError();
    }
  }

  // Lokaler Entwicklungs-Fallback (nur ohne DATABASE_URL)
  try {
    const allBookings = await ensureLocalFile();
    return allBookings.filter((b) => b.date === dateStr && b.status !== "cancelled");
  } catch (err) {
    console.error("[Database] Local read error:", err);
    throw new DatabaseUnavailableError();
  }
}

/**
 * Erstellt eine neue Buchung in der Neon-Datenbank (oder lokal ohne DATABASE_URL).
 * Schützt gegen Race-Conditions über den partiellen Unique-Index (Postgres Code 23505).
 */
export async function createBooking(
  data: Omit<BookingRecord, "id" | "createdAt" | "status">
): Promise<BookingRecord> {
  const newBooking: BookingRecord = {
    ...data,
    id: generateBookingId(),
    status: "confirmed",
    createdAt: new Date().toISOString(),
  };

  const dbUrl = process.env.DATABASE_URL;

  if (dbUrl) {
    try {
      const sql = neon(dbUrl);
      await initNeonTable(sql);

      const existing = (await sql`
        SELECT id FROM bookings
        WHERE date = ${newBooking.date} AND time = ${newBooking.time} AND status != 'cancelled'
        LIMIT 1
      `) as Record<string, unknown>[];

      if (existing.length > 0) {
        throw new BookingConflictError();
      }

      await sql`
        INSERT INTO bookings (id, name, email, phone, service, addons, date, time, notes, status, created_at)
        VALUES (
          ${newBooking.id},
          ${newBooking.name},
          ${newBooking.email},
          ${newBooking.phone},
          ${newBooking.service},
          ${JSON.stringify(newBooking.addons)},
          ${newBooking.date},
          ${newBooking.time},
          ${newBooking.notes || ""},
          ${newBooking.status},
          ${newBooking.createdAt}
        )
      `;

      return newBooking;
    } catch (error: unknown) {
      if (error instanceof BookingConflictError) {
        throw error;
      }
      const pgCode =
        typeof error === "object" && error !== null && "code" in error
          ? String((error as { code?: unknown }).code)
          : "";
      if (pgCode === "23505") {
        throw new BookingConflictError();
      }
      console.error("[Database] Neon Insert Error:", error);
      throw new DatabaseUnavailableError();
    }
  }

  // Lokaler Entwicklungs-Fallback (nur ohne DATABASE_URL)
  try {
    const allBookings = await ensureLocalFile();
    const isTaken = allBookings.some(
      (b) =>
        b.date === newBooking.date &&
        b.time === newBooking.time &&
        b.status !== "cancelled"
    );

    if (isTaken) {
      throw new BookingConflictError();
    }

    allBookings.push(newBooking);
    await fs.writeFile(LOCAL_STORAGE_FILE, JSON.stringify(allBookings, null, 2), "utf-8");
    return newBooking;
  } catch (err: unknown) {
    if (err instanceof BookingConflictError) {
      throw err;
    }
    console.error("[Database] Local fallback write error:", err);
    throw new DatabaseUnavailableError();
  }
}
