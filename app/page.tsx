"use client";

import Link from "next/link";
import Image from "next/image";
import {
  CalendarCheck2,
  Clock,
  Mail,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import Booking from "@/components/Booking";
import FadeIn from "@/components/FadeIn";

export default function HomePage() {
  return (
    <div className="relative flex min-h-screen flex-col overflow-x-clip">
      {/* Ambient background glow + subtle grid */}
      <div className="hero-halo pointer-events-none fixed inset-x-0 top-0 -z-10 h-[620px]" />
      <div className="ambient-grid pointer-events-none fixed inset-x-0 top-0 -z-10 h-[560px]" />

      {/* Minimal Top Utility Bar */}
      <header className="sticky top-0 z-40 border-b border-white/8 bg-matte/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3.5">
          <div className="flex items-center gap-3">
            <div className="relative h-8 w-24 shrink-0 overflow-hidden rounded-lg border border-amber/35 bg-black px-1.5 py-0.5 shadow-[0_0_16px_rgba(232,186,132,0.18)]">
              <Image
                src="/images/gmcutz-logo.png"
                alt="GM-CUTZ Logo"
                fill
                sizes="96px"
                className="object-contain p-0.5"
              />
            </div>
            <div className="hidden items-center gap-2 sm:flex">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
              </span>
              <span className="font-mono text-[10px] tracking-[0.22em] text-muted uppercase">
                Online-Buchung aktiv
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <a
              href="#booking"
              className="rounded-full border border-amber/45 bg-amber/10 px-4 py-1.5 text-[10px] font-bold tracking-[0.2em] text-amber uppercase transition hover:bg-amber hover:text-black"
            >
              Termin wählen
            </a>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Compact Brand Hero featuring the Homepage LED Logo */}
        <section className="mx-auto max-w-6xl px-5 pt-10 pb-10 sm:pt-14 sm:pb-12">
          <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
            {/* Left: Crisp Intro & Trust Badges */}
            <FadeIn className="flex flex-col items-center text-center lg:col-span-6 lg:items-start lg:text-left">
              <div className="inline-flex items-center gap-2 rounded-full border border-amber/30 bg-amber/10 px-3.5 py-1 text-[10px] font-bold tracking-[0.26em] text-amber uppercase">
                <Sparkles size={11} />
                1-on-1 Private Barber Studio
              </div>

              <h1 className="mt-5 text-3xl font-black leading-[1.06] tracking-tight text-warm sm:text-5xl">
                DEIN TERMIN.{" "}
                <span className="gold-gradient-text">SOFORT GEBUCHT.</span>
              </h1>

              <p className="mt-4 max-w-lg text-sm leading-relaxed text-muted sm:text-[15px]">
                Wähle deinen Schnitt, deinen Wunschtag und einen freien Zeitslot
                — Bestätigung und Kalenderdatei (.ics) gehen direkt per E-Mail
                an dich raus.
              </p>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5 lg:justify-start">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-card/80 px-3 py-1.5 text-[11px] font-medium text-warm/90">
                  <CalendarCheck2 size={13} className="text-amber" />
                  Sofortbestätigung & .ics
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-card/80 px-3 py-1.5 text-[11px] font-medium text-warm/90">
                  <ShieldCheck size={13} className="text-amber" />
                  Ohne Wartezeit
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-card/80 px-3 py-1.5 text-[11px] font-medium text-warm/90">
                  <Clock size={13} className="text-amber" />
                  Mo–Fr 16–21 · Sa–So 13–20
                </span>
              </div>
            </FadeIn>

            {/* Right: Signature GM-CUTZ LED Logo Card from Homepage */}
            <FadeIn delay={0.1} className="w-full lg:col-span-6">
              <div className="relative mx-auto w-full max-w-lg overflow-hidden rounded-3xl border border-amber/40 bg-black p-6 shadow-[0_0_70px_rgba(232,186,132,0.22)] sm:p-9">
                {/* Ambient gold LED glow behind the neon logo */}
                <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(232,186,132,0.22),transparent_70%)]" />

                <div className="relative aspect-[2170/725] w-full">
                  <Image
                    src="/images/gmcutz-logo.png"
                    alt="GM-CUTZ Neon Logo"
                    fill
                    priority
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 520px"
                    className="object-contain drop-shadow-[0_0_40px_rgba(232,186,132,0.55)] transition-transform duration-700 hover:scale-[1.03]"
                  />
                </div>
              </div>
            </FadeIn>
          </div>
        </section>

        {/* Main Booking Configurator */}
        <section id="booking" className="scroll-mt-24 px-5 pb-20">
          <Booking />
        </section>
      </main>

      {/* Ultra-clean minimal footer */}
      <footer className="border-t border-white/8 bg-charcoal/60">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-5 px-5 py-8 text-xs text-muted sm:flex-row">
          <div className="flex flex-col items-center gap-1 sm:items-start">
            <span className="font-black tracking-tight text-warm">GM-CUTZ</span>
            <span className="text-[11px] text-muted/80">
              Private 1-on-1 Barber Studio · Online-Terminbuchung
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4 text-[11px]">
            <a
              href="mailto:gmcutzz774@gmail.com"
              className="inline-flex items-center gap-1.5 transition hover:text-amber"
            >
              <Mail size={12} className="text-amber" />
              gmcutzz774@gmail.com
            </a>
            <span className="hidden text-white/15 sm:inline">|</span>
            <Link href="/impressum" className="transition hover:text-amber">
              Impressum
            </Link>
            <Link href="/datenschutz" className="transition hover:text-amber">
              Datenschutz
            </Link>
          </div>

          <p className="text-[10px] text-muted/60">
            © {new Date().getFullYear()} GM-CUTZ
          </p>
        </div>
      </footer>
    </div>
  );
}
