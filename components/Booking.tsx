"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Check,
  Scissors,
  Shield,
  Calendar as CalendarIcon,
  Clock,
  User,
  Mail,
  Phone,
  Sparkles,
  AlertCircle,
  Loader2,
  CheckCircle2,
  ArrowRight,
  RotateCcw,
} from "lucide-react";
import {
  BOOKING_ADDONS,
  BOOKING_SERVICES,
  BOOKING_WINDOW_DAYS,
  addDaysToDateStr,
  formatDisplayDate,
  getBerlinTime,
} from "@/lib/schedule";
import { hasEveningSchedule } from "@/lib/schedule-overrides";

interface TimeSlot {
  time: string;
  available: boolean;
}

interface BookingResponse {
  id: string;
  name: string;
  email: string;
  phone: string;
  service: string;
  addons?: string[];
  date: string;
  time: string;
  notes?: string;
}

interface EmailStatus {
  customerSent: boolean;
  adminSent: boolean;
  simulated: boolean;
}

// Erzeugt die nächsten 14 buchbaren Tage ab heute in Berliner Zeitzone (Europe/Berlin)
function generateNextDays(count = BOOKING_WINDOW_DAYS) {
  const result: {
    dateStr: string;
    dayNum: string;
    monthLabel: string;
    weekday: string;
    isToday: boolean;
  }[] = [];
  const { todayStr } = getBerlinTime();

  for (let i = 0; i < count; i++) {
    const dateStr = addDaysToDateStr(todayStr, i);
    const [year, month, day] = dateStr.split("-").map(Number);
    const d = new Date(Date.UTC(year, month - 1, day));
    const weekday = d
      .toLocaleDateString("de-DE", { timeZone: "UTC", weekday: "short" })
      .replace(".", "");
    const monthLabel = d
      .toLocaleDateString("de-DE", { timeZone: "UTC", month: "short" })
      .replace(".", "");
    result.push({
      dateStr,
      dayNum: String(day).padStart(2, "0"),
      monthLabel,
      weekday,
      isToday: i === 0,
    });
  }

  return result;
}

function StepHeading({
  number,
  icon,
  title,
  hint,
}: {
  number: string;
  icon?: React.ReactNode;
  title: string;
  hint?: React.ReactNode;
}) {
  return (
    <div className="mb-3.5 flex items-center justify-between gap-2">
      <div className="flex items-center gap-2.5">
        <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-md border border-amber/30 bg-amber/10 px-1.5 font-mono text-[10px] font-bold text-amber">
          {number}
        </span>
        <span className="flex items-center gap-1.5 text-[11px] font-bold tracking-[0.2em] text-warm uppercase">
          {icon}
          {title}
        </span>
      </div>
      {hint && <div className="text-[10px] font-mono text-muted">{hint}</div>}
    </div>
  );
}

export default function Booking() {
  const availableDays = useMemo(() => generateNextDays(BOOKING_WINDOW_DAYS), []);

  const [selectedService, setSelectedService] = useState<string>(BOOKING_SERVICES[0].id);
  const [selectedAddons, setSelectedAddons] = useState<string[]>([]);
  const [selectedDate, setSelectedDate] = useState<string>(
    availableDays[0]?.dateStr || ""
  );
  const [selectedTime, setSelectedTime] = useState<string>("");

  // Zeitslots vom Server
  const [slots, setSlots] = useState<TimeSlot[]>([]);
  const [loadingSlots, setLoadingSlots] = useState<boolean>(false);
  const [dayBlockedInfo, setDayBlockedInfo] = useState<{
    isBlocked: boolean;
    reason: string | null;
  } | null>(null);
  const [slotsVersion, setSlotsVersion] = useState(0);

  // Kontaktdaten Formular
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [website, setWebsite] = useState(""); // Honeypot gegen Bots

  // Buchungs-Status
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successBooking, setSuccessBooking] = useState<BookingResponse | null>(
    null
  );
  const [emailStatus, setEmailStatus] = useState<EmailStatus | null>(null);

  const activeService =
    BOOKING_SERVICES.find((s) => s.id === selectedService) || BOOKING_SERVICES[0];
  const freeSlotCount = slots.filter((s) => s.available).length;

  const toggleAddon = (id: string) => {
    setSelectedAddons((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  // Slots für das gewählte Datum laden
  useEffect(() => {
    if (!selectedDate) return;
    let isMounted = true;
    setLoadingSlots(true);
    setSelectedTime("");
    setErrorMsg(null);
    setDayBlockedInfo(null);

    fetch(`/api/bookings/slots?date=${selectedDate}`, { cache: "no-store" })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Fehler beim Laden der Zeitslots");
        }
        return data;
      })
      .then((data) => {
        if (!isMounted) return;
        if (data.slots && Array.isArray(data.slots)) {
          setSlots(data.slots);
          setDayBlockedInfo({
            isBlocked: !!data.isDayBlocked,
            reason: data.blockedReason || null,
          });
          // Automatisch den ersten freien Slot vorwählen
          const firstFree = data.slots.find((s: TimeSlot) => s.available);
          if (firstFree) {
            setSelectedTime(firstFree.time);
          }
        } else {
          setSlots([]);
          setDayBlockedInfo(null);
        }
      })
      .catch((err) => {
        console.error("Fehler beim Laden der Slots:", err);
        if (isMounted) {
          setErrorMsg(err.message || "Fehler beim Laden der Zeitslots");
          setSlots([]);
        }
      })
      .finally(() => {
        if (isMounted) setLoadingSlots(false);
      });

    return () => {
      isMounted = false;
    };
  }, [selectedDate, slotsVersion]);

  const handleReset = useCallback(() => {
    setSuccessBooking(null);
    setEmailStatus(null);
    setName("");
    setEmail("");
    setPhone("");
    setNotes("");
    setPrivacyAccepted(false);
    setWebsite("");
    setSelectedAddons([]);
    setErrorMsg(null);
    setSlotsVersion((v) => v + 1);
  }, []);

  // Buchung abschicken
  const handleSubmitBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!name.trim() || name.trim().length < 2) {
      setErrorMsg("Bitte gib deinen Vor- und Nachnamen an.");
      return;
    }
    if (!email.trim() || !email.includes("@")) {
      setErrorMsg(
        "Bitte gib eine gültige E-Mail-Adresse für die Bestätigung an."
      );
      return;
    }
    if (!phone.trim() || phone.replace(/[^0-9]/g, "").length < 6) {
      setErrorMsg("Bitte gib eine Mobilnummer / WhatsApp für Rückfragen an.");
      return;
    }
    if (!selectedTime) {
      setErrorMsg("Bitte wähle eine freie Uhrzeit aus.");
      return;
    }
    if (!privacyAccepted) {
      setErrorMsg("Bitte bestätige die Hinweise zum Datenschutz.");
      return;
    }

    setSubmitting(true);

    try {
      const addonNames = selectedAddons
        .map((id) => BOOKING_ADDONS.find((a) => a.id === id)?.name)
        .filter(Boolean);

      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          phone,
          service: activeService.name,
          addons: addonNames,
          date: selectedDate,
          time: selectedTime,
          notes,
          privacyAccepted,
          website,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Buchung fehlgeschlagen.");
      }

      setSuccessBooking(data.booking);
      setEmailStatus(data.emailStatus ?? null);
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Ein unerwarteter Fehler ist aufgetreten.";
      setErrorMsg(message);
    } finally {
      setSubmitting(false);
    }
  };

  // Erfolgsanzeige nach der Buchung
  if (successBooking) {
    return (
      <div className="mx-auto max-w-2xl overflow-hidden rounded-3xl border border-amber/40 bg-gradient-to-b from-card via-card to-matte p-7 text-center shadow-[0_0_60px_rgba(232,186,132,0.16)] sm:p-12">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-emerald-400/40 bg-emerald-500/10 text-emerald-400 shadow-[0_0_25px_rgba(52,211,153,0.25)]">
          <CheckCircle2 size={34} />
        </div>

        <span className="mt-6 inline-flex items-center gap-1.5 rounded-full border border-amber/30 bg-amber/10 px-4 py-1 font-mono text-[10px] tracking-[0.28em] text-amber uppercase">
          <Sparkles size={11} /> Buchung bestätigt
        </span>

        <h3 className="mt-4 text-2xl font-black tracking-tight text-warm sm:text-3xl">
          Dein Termin steht, {successBooking.name.toUpperCase()}!
        </h3>

        {emailStatus?.customerSent ? (
          <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-muted">
            Eine verbindliche Bestätigung inklusive{" "}
            <strong className="text-amber">.ics-Kalenderdatei</strong> wurde an{" "}
            <span className="font-semibold text-warm">
              {successBooking.email}
            </span>{" "}
            gesendet.
            {emailStatus.adminSent
              ? " Gio wurde ebenfalls direkt benachrichtigt."
              : ""}
          </p>
        ) : (
          <div className="mx-auto mt-4 max-w-lg rounded-2xl border border-amber/35 bg-amber/10 p-4 text-xs leading-relaxed text-amber">
            Dein Termin ist verbindlich unter der Buchungs-ID{" "}
            <strong className="font-mono">{successBooking.id}</strong>{" "}
            gespeichert. Die Bestätigungs-E-Mail konnte gerade nicht automatisch
            zugestellt werden — bitte notiere dir deine Buchungs-ID und melde
            dich bei Bedarf per E-Mail an{" "}
            <a
              href="mailto:gmcutzz774@gmail.com"
              className="underline hover:text-warm"
            >
              gmcutzz774@gmail.com
            </a>
            .
          </div>
        )}

        {/* Ticket Box */}
        <div className="mt-8 space-y-3.5 rounded-2xl border border-white/10 bg-matte/80 p-6 text-left">
          <div className="flex items-center justify-between border-b border-dashed border-white/10 pb-3.5">
            <span className="font-mono text-[11px] tracking-wider text-muted uppercase">
              Buchungs-ID
            </span>
            <span className="rounded-md border border-amber/30 bg-amber/10 px-2.5 py-0.5 font-mono text-sm font-bold text-amber">
              {successBooking.id}
            </span>
          </div>

          <div className="flex items-center justify-between gap-4 border-b border-white/5 pb-3">
            <span className="text-xs text-muted">Datum & Uhrzeit</span>
            <span className="text-right text-sm font-bold text-warm">
              {formatDisplayDate(successBooking.date)} um {successBooking.time}{" "}
              Uhr
            </span>
          </div>

          <div className="flex items-center justify-between gap-4 border-b border-white/5 pb-3">
            <span className="text-xs text-muted">Service</span>
            <span className="text-right text-sm font-bold text-warm">
              {successBooking.service}
            </span>
          </div>

          {successBooking.addons && successBooking.addons.length > 0 && (
            <div className="flex items-center justify-between gap-4 border-b border-white/5 pb-3">
              <span className="text-xs text-muted">Extras</span>
              <span className="text-right text-sm text-warm/90">
                {successBooking.addons.join(", ")}
              </span>
            </div>
          )}

          <div className="flex items-center justify-between gap-4 pt-1">
            <span className="text-xs text-muted">Location</span>
            <span className="text-right text-xs font-bold text-amber">
              GM-CUTZ Private Studio (1-on-1)
            </span>
          </div>
        </div>

        <p className="mt-5 text-[11px] text-muted">
          Bitte sei ca. <span className="font-semibold text-warm">5 Minuten</span>{" "}
          vor deinem Termin vor Ort.
        </p>

        <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-amber/40 bg-amber/10 px-6 py-3 text-xs font-bold tracking-[0.2em] text-amber transition hover:bg-amber hover:text-black sm:w-auto"
          >
            <RotateCcw size={14} /> WEITEREN TERMIN BUCHEN
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmitBooking} noValidate className="mx-auto w-full max-w-6xl">
      <div className="grid gap-6 lg:grid-cols-12 lg:gap-8">
        {/* Left Column: Step-by-Step Konfigurator */}
        <div className="space-y-8 rounded-3xl border border-white/10 bg-card/90 p-5 shadow-[0_25px_80px_rgba(0,0,0,0.45)] backdrop-blur-sm sm:p-8 lg:col-span-7">
          {/* Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/8 pb-5">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-amber/35 bg-amber/10 text-amber shadow-[0_0_20px_rgba(232,186,132,0.12)]">
                <Scissors size={20} strokeWidth={1.9} />
              </div>
              <div>
                <h2 className="text-lg font-black tracking-tight text-warm sm:text-xl">
                  Termin konfigurieren
                </h2>
                <p className="text-xs text-muted">
                  Wähle Service, Datum & freien Slot in unter 60 Sekunden.
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-3 py-1 font-mono text-[10px] font-semibold tracking-wider text-emerald-300 uppercase">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Live-Slots
            </span>
          </div>

          {/* 01 Service Selection */}
          <div>
            <StepHeading number="01" title="Service wählen" />
            <div className="space-y-2.5">
              {BOOKING_SERVICES.map((s) => {
                const isSelected = selectedService === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSelectedService(s.id)}
                    aria-pressed={isSelected}
                    className={`group flex w-full items-start gap-3.5 rounded-2xl border p-4 text-left transition-all duration-200 ${
                      isSelected
                        ? "border-amber/80 bg-amber/[0.07] shadow-[0_0_25px_rgba(232,186,132,0.1)]"
                        : "border-white/7 bg-matte/55 hover:border-white/20 hover:bg-white/[0.03]"
                    }`}
                  >
                    <div
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition ${
                        isSelected
                          ? "border-amber bg-amber text-black"
                          : "border-white/25 bg-transparent group-hover:border-amber/50"
                      }`}
                    >
                      {isSelected && <Check size={12} strokeWidth={3} />}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-warm">{s.name}</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-muted">
                        {s.desc}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 02 Optional Add-ons */}
          <div>
            <StepHeading
              number="02"
              title="Optionale Upgrades"
              hint="OPTIONAL"
            />
            <div className="grid gap-2.5 sm:grid-cols-2">
              {BOOKING_ADDONS.map((a) => {
                const isChecked = selectedAddons.includes(a.id);
                return (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => toggleAddon(a.id)}
                    aria-pressed={isChecked}
                    className={`flex items-center gap-2.5 rounded-2xl border p-3.5 text-left text-xs font-semibold transition-all duration-200 ${
                      isChecked
                        ? "border-amber/70 bg-amber/10 text-warm shadow-[0_0_18px_rgba(232,186,132,0.08)]"
                        : "border-white/7 bg-matte/50 text-muted hover:border-white/20 hover:text-warm"
                    }`}
                  >
                    <div
                      className={`flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-md border transition ${
                        isChecked
                          ? "border-amber bg-amber text-black"
                          : "border-white/25"
                      }`}
                    >
                      {isChecked && <Check size={11} strokeWidth={3} />}
                    </div>
                    <span>{a.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 03 Date Picker */}
          <div>
            <StepHeading
              number="03"
              icon={<CalendarIcon size={13} className="text-amber" />}
              title="Wunschdatum wählen"
              hint="NÄCHSTE 14 TAGE"
            />

            <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
              {availableDays.map((d) => {
                const isSelected = selectedDate === d.dateStr;
                return (
                  <button
                    key={d.dateStr}
                    type="button"
                    onClick={() => setSelectedDate(d.dateStr)}
                    aria-pressed={isSelected}
                    className={`relative flex flex-col items-center justify-center rounded-2xl border px-1.5 py-2.5 text-center transition-all duration-200 ${
                      isSelected
                        ? "border-amber bg-amber/15 text-amber shadow-[0_0_18px_rgba(232,186,132,0.18)]"
                        : "border-white/7 bg-matte/65 text-muted hover:border-white/20 hover:text-warm"
                    }`}
                  >
                    <span className="font-mono text-[9px] tracking-widest uppercase">
                      {d.isToday ? "Heute" : d.weekday}
                    </span>
                    <span className="mt-0.5 text-base font-black leading-none text-warm">
                      {d.dayNum}
                    </span>
                    <span
                      className={`mt-1 font-mono text-[9px] uppercase ${
                        isSelected ? "text-amber" : "text-muted/80"
                      }`}
                    >
                      {d.monthLabel}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 04 Time Slot Picker */}
          <div>
            <StepHeading
              number="04"
              icon={<Clock size={13} className="text-amber" />}
              title="Freie Uhrzeit wählen"
              hint={
                loadingSlots ? (
                  <span className="flex items-center gap-1 text-amber">
                    <Loader2 size={10} className="animate-spin" /> Lädt...
                  </span>
                ) : !dayBlockedInfo?.isBlocked && slots.length > 0 ? (
                  <span
                    className={
                      freeSlotCount > 0 ? "text-emerald-400" : "text-red-400"
                    }
                  >
                    {freeSlotCount}{" "}
                    {freeSlotCount === 1 ? "Slot frei" : "Slots frei"}
                  </span>
                ) : null
              }
            />

            {loadingSlots ? (
              <div className="flex h-24 items-center justify-center rounded-2xl border border-white/7 bg-matte/40">
                <Loader2 size={20} className="animate-spin text-amber" />
              </div>
            ) : dayBlockedInfo?.isBlocked ? (
              <div className="space-y-2 rounded-2xl border border-amber/40 bg-gradient-to-b from-amber/10 to-transparent p-5 text-center">
                <div className="flex items-center justify-center gap-2 text-sm font-bold text-amber">
                  <AlertCircle size={18} className="shrink-0 text-amber" />
                  <span>Dieser Tag ist für Online-Buchungen gesperrt</span>
                </div>
                <p className="text-xs leading-relaxed text-muted">
                  {dayBlockedInfo.reason
                    ? `Hinweis vom Studio: ${dayBlockedInfo.reason}`
                    : "Das Studio ist an diesem Tag geschlossen oder vergibt keine Online-Termine."}
                </p>
                <p className="pt-1 text-[11px] font-semibold text-amber/90">
                  Bitte wähle oben ein anderes Wunschdatum aus.
                </p>
              </div>
            ) : slots.length > 0 && slots.every((s) => !s.available) ? (
              <div className="space-y-2 rounded-2xl border border-white/10 bg-matte/50 p-5 text-center">
                <div className="flex items-center justify-center gap-2 text-sm font-bold text-warm">
                  <AlertCircle size={18} className="shrink-0 text-amber" />
                  <span>Alle Termine an diesem Tag sind vergeben</span>
                </div>
                <p className="text-xs leading-relaxed text-muted">
                  Für dieses Datum sind leider keine freien Zeitslots mehr
                  verfügbar. Bitte wähle einen anderen Tag.
                </p>
              </div>
            ) : slots.length === 0 ? (
              <div className="rounded-2xl border border-white/7 bg-matte/45 p-5 text-center text-xs text-muted">
                Keine Slots für dieses Datum verfügbar.
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
                {slots.map((slot) => {
                  const isSelected = selectedTime === slot.time;
                  if (!slot.available) {
                    return (
                      <div
                        key={slot.time}
                        aria-disabled="true"
                        className="flex cursor-not-allowed flex-col items-center justify-center rounded-2xl border border-white/5 bg-matte/25 py-3 text-center opacity-35"
                      >
                        <span className="text-xs font-semibold text-muted line-through">
                          {slot.time}
                        </span>
                        <span className="mt-0.5 font-mono text-[8px] text-red-400 uppercase">
                          Belegt
                        </span>
                      </div>
                    );
                  }

                  return (
                    <button
                      key={slot.time}
                      type="button"
                      onClick={() => setSelectedTime(slot.time)}
                      aria-pressed={isSelected}
                      className={`flex flex-col items-center justify-center rounded-2xl border py-3 text-center transition-all duration-200 ${
                        isSelected
                          ? "border-amber bg-amber/20 font-bold text-amber shadow-[0_0_20px_rgba(232,186,132,0.18)]"
                          : "border-white/7 bg-matte/65 text-warm/90 hover:border-amber/40 hover:text-amber"
                      }`}
                    >
                      <span className="text-xs font-bold">{slot.time} Uhr</span>
                      <span className="mt-0.5 font-mono text-[8px] tracking-wider text-emerald-400 uppercase">
                        Frei
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* 05 Customer Contact Details */}
          <div className="border-t border-white/10 pt-7">
            <StepHeading
              number="05"
              icon={<User size={13} className="text-amber" />}
              title="Deine Kontaktdaten"
              hint="FÜR BESTÄTIGUNG & .ICS"
            />

            <div className="space-y-4">
              <div>
                <label
                  htmlFor="booking-name"
                  className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-muted"
                >
                  <User size={12} className="text-amber" /> Vor- & Nachname *
                </label>
                <input
                  id="booking-name"
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="z. B. Alex Müller"
                  className="w-full rounded-xl border border-white/10 bg-matte/85 px-4 py-3 text-sm text-warm placeholder-white/25 transition focus:border-amber focus:ring-1 focus:ring-amber/60 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="booking-email"
                    className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-muted"
                  >
                    <Mail size={12} className="text-amber" /> E-Mail-Adresse *
                  </label>
                  <input
                    id="booking-email"
                    type="email"
                    required
                    maxLength={254}
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="alex@beispiel.de"
                    className="w-full rounded-xl border border-white/10 bg-matte/85 px-4 py-3 text-sm text-warm placeholder-white/25 transition focus:border-amber focus:ring-1 focus:ring-amber/60 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="booking-phone"
                    className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-muted"
                  >
                    <Phone size={12} className="text-amber" /> Mobilnummer /
                    WhatsApp *
                  </label>
                  <input
                    id="booking-phone"
                    type="tel"
                    required
                    maxLength={30}
                    autoComplete="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="z. B. 0176 12345678"
                    className="w-full rounded-xl border border-white/10 bg-matte/85 px-4 py-3 text-sm text-warm placeholder-white/25 transition focus:border-amber focus:ring-1 focus:ring-amber/60 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="booking-notes"
                  className="mb-1.5 block text-xs font-semibold text-muted"
                >
                  Besondere Wünsche oder Notiz (optional)
                </label>
                <textarea
                  id="booking-notes"
                  rows={2}
                  maxLength={500}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="z. B. Locken, dichter Bart, erster Besuch..."
                  className="w-full resize-none rounded-xl border border-white/10 bg-matte/85 px-4 py-3 text-sm text-warm placeholder-white/25 transition focus:border-amber focus:ring-1 focus:ring-amber/60 focus:outline-none"
                />
              </div>

              {/* Unsichtbares Honeypot-Feld gegen einfache Bots */}
              <div className="pointer-events-none absolute -left-[9999px] h-0 w-0 overflow-hidden opacity-0" aria-hidden="true">
                <label htmlFor="booking-website">Website</label>
                <input
                  id="booking-website"
                  type="text"
                  name="website"
                  tabIndex={-1}
                  autoComplete="off"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                />
              </div>

              {/* DSGVO-Hinweis & Checkbox */}
              <label
                htmlFor="booking-privacy"
                className="flex cursor-pointer items-start gap-3 rounded-2xl border border-white/10 bg-matte/55 p-3.5 text-xs leading-relaxed text-muted transition hover:border-amber/35"
              >
                <input
                  id="booking-privacy"
                  type="checkbox"
                  required
                  checked={privacyAccepted}
                  onChange={(e) => setPrivacyAccepted(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-[#e8ba84]"
                />
                <span>
                  Ich habe die{" "}
                  <Link
                    href="/datenschutz"
                    target="_blank"
                    className="font-semibold text-amber underline-offset-2 hover:underline"
                  >
                    Datenschutzerklärung
                  </Link>{" "}
                  zur Kenntnis genommen. Meine Angaben werden ausschließlich zur
                  Terminverwaltung und -bestätigung verarbeitet. *
                </span>
              </label>
            </div>
          </div>
        </div>

        {/* Right Column: Sticky Reservation Pass */}
        <div className="flex flex-col lg:col-span-5">
          <div className="sticky top-24 overflow-hidden rounded-3xl border border-amber/35 bg-gradient-to-b from-card via-card to-matte p-6 shadow-[0_25px_70px_rgba(0,0,0,0.6),0_0_40px_rgba(232,186,132,0.08)] sm:p-8">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div>
                <span className="font-mono text-[9px] tracking-[0.32em] text-amber uppercase">
                  Reservation Pass
                </span>
                <h3 className="mt-0.5 text-xl font-black tracking-tight text-warm">
                  GM-CUTZ TERMIN
                </h3>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber/30 bg-amber/10 text-amber">
                <Shield size={20} strokeWidth={1.8} />
              </div>
            </div>

            <div className="mt-6 space-y-3.5">
              <div className="rounded-2xl border border-white/7 bg-matte/70 p-4">
                <span className="block font-mono text-[9px] tracking-widest text-muted uppercase">
                  Gewählter Service
                </span>
                <p className="mt-1 text-sm font-bold text-warm">
                  {activeService.name}
                </p>
              </div>

              {selectedAddons.length > 0 && (
                <div className="rounded-2xl border border-white/7 bg-matte/70 p-4">
                  <span className="block font-mono text-[9px] tracking-widest text-muted uppercase">
                    Extras & Finish
                  </span>
                  <ul className="mt-1.5 space-y-1">
                    {selectedAddons.map((id) => {
                      const item = BOOKING_ADDONS.find((a) => a.id === id);
                      return (
                        <li
                          key={id}
                          className="flex items-center gap-2 text-xs text-warm/90"
                        >
                          <Check size={12} className="shrink-0 text-amber" />
                          <span>{item?.name}</span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl border border-white/7 bg-matte/70 p-3.5 text-center">
                  <span className="font-mono text-[9px] tracking-widest text-muted uppercase">
                    Datum
                  </span>
                  <p className="mt-1 text-sm font-black text-warm">
                    {formatDisplayDate(selectedDate)}
                  </p>
                </div>
                <div className="rounded-2xl border border-white/7 bg-matte/70 p-3.5 text-center">
                  <span className="font-mono text-[9px] tracking-widest text-muted uppercase">
                    Uhrzeit
                  </span>
                  <p className="mt-1 text-sm font-black text-amber">
                    {selectedTime ? `${selectedTime} Uhr` : "—"}
                  </p>
                </div>
              </div>

              {/* Studio Info Badge */}
              <div className="rounded-2xl border border-amber/20 bg-amber/[0.05] p-4 text-[11px] text-muted">
                <div className="mb-1.5 flex items-center gap-1.5 font-semibold text-amber">
                  <Clock size={12} /> Studio Öffnungszeiten
                </div>
                {hasEveningSchedule(selectedDate) ? (
                  <div>
                    Für diesen Tag: Terminbeginn um 19:30, 20:30, 21:30 oder
                    22:00 Uhr
                  </div>
                ) : (
                  <div className="space-y-0.5">
                    <div className="flex justify-between">
                      <span>Mo – Fr</span>
                      <span className="font-semibold text-warm">
                        16:00 – 21:00 Uhr
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Sa – So</span>
                      <span className="font-semibold text-warm">
                        13:00 – 20:00 Uhr
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2 rounded-2xl border border-red-500/35 bg-red-500/10 p-3.5 text-xs text-red-300"
              >
                <AlertCircle size={15} className="mt-0.5 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="mt-7 border-t border-dashed border-white/15 pt-6">
              <button
                type="submit"
                disabled={submitting}
                className="btn-shimmer group flex w-full items-center justify-center gap-2 rounded-full border border-amber bg-amber/15 py-4 text-xs font-bold tracking-[0.22em] text-warm shadow-[0_0_28px_rgba(232,186,132,0.22)] transition hover:bg-amber hover:text-black disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    WIRD RESERVIERT...
                  </>
                ) : (
                  <>
                    VERBINDLICH RESERVIEREN
                    <ArrowRight
                      size={15}
                      className="transition-transform group-hover:translate-x-0.5"
                    />
                  </>
                )}
              </button>

              <p className="mt-3.5 text-center text-[10px] leading-relaxed text-muted">
                Sofortige Zusage ohne Wartezeit. Bestätigung &{" "}
                <span className="text-warm/90">.ics-Kalenderdatei</span> gehen
                direkt an deine E-Mail.
              </p>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}
