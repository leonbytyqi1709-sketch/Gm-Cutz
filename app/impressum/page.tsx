import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Impressum — GM-CUTZ",
  description: "Anbieterkennzeichnung und rechtliche Angaben für GM-CUTZ.",
};

export default function ImpressumPage() {
  return (
    <div className="relative min-h-screen overflow-x-clip bg-matte text-white">
      <div className="hero-halo pointer-events-none fixed inset-x-0 top-0 -z-10 h-[420px]" />

      <header className="sticky top-0 z-40 border-b border-white/8 bg-matte/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-5 py-3.5">
          <Link href="/" className="flex items-center gap-3">
            <div className="relative h-8 w-24 shrink-0 overflow-hidden rounded-lg border border-amber/35 bg-black px-1.5 py-0.5">
              <Image
                src="/images/gmcutz-logo.png"
                alt="GM-CUTZ Logo"
                fill
                sizes="96px"
                className="object-contain p-0.5"
              />
            </div>
          </Link>
          <Link
            href="/"
            className="rounded-full border border-white/15 bg-white/[0.03] px-4 py-1.5 text-[10px] font-bold tracking-[0.18em] text-warm uppercase transition hover:border-amber/50 hover:text-amber"
          >
            ← Zur Terminbuchung
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-5 py-12 sm:py-16">
        <div className="rounded-3xl border border-white/10 bg-card/90 p-6 shadow-[0_25px_80px_rgba(0,0,0,0.45)] sm:p-10">
          <span className="font-mono text-[10px] tracking-[0.28em] text-amber uppercase">
            Rechtliche Hinweise
          </span>
          <h1 className="mt-2 text-3xl font-black tracking-tight text-warm sm:text-4xl">
            Impressum
          </h1>
          <p className="mt-3 text-xs text-muted">
            Hinweis: Bitte trage vor dem Livegang die gesetzlich erforderlichen
            Angaben in die Platzhalter (<span className="font-mono text-amber">[...]</span>) ein.
          </p>

          <div className="mt-8 space-y-6 text-sm leading-relaxed text-muted">
            <section>
              <h2 className="text-base font-bold text-warm">
                Angaben gemäß § 5 DDG
              </h2>
              <div className="mt-3 rounded-2xl border border-white/10 bg-matte/70 p-4 text-xs text-warm/90">
                <p className="font-bold">GM-CUTZ</p>
                <p className="mt-1">[Vor- und Nachname des Inhabers]</p>
                <p>[Straße und Hausnummer]</p>
                <p>[PLZ und Ort]</p>
                <p>Deutschland</p>
              </div>
            </section>

            <section>
              <h2 className="text-base font-bold text-warm">Kontakt</h2>
              <p className="mt-2">
                E-Mail:{" "}
                <a
                  href="mailto:gmcutzz774@gmail.com"
                  className="text-amber hover:underline"
                >
                  gmcutzz774@gmail.com
                </a>
              </p>
            </section>

            <section>
              <h2 className="text-base font-bold text-warm">Umsatzsteuer</h2>
              <p className="mt-2">
                [Umsatzsteuer-Identifikationsnummer gemäß § 27a UStG oder
                Hinweis auf Kleinunternehmerregelung gemäß § 19 UStG eintragen]
              </p>
            </section>

            <section>
              <h2 className="text-base font-bold text-warm">
                Verbraucherstreitbeilegung
              </h2>
              <p className="mt-2">
                Wir sind nicht bereit oder verpflichtet, an
                Streitbeilegungsverfahren vor einer
                Verbraucherschlichtungsstelle teilzunehmen.
              </p>
            </section>

            <p className="border-t border-white/10 pt-6 text-[11px] text-muted/70">
              <Link href="/datenschutz" className="text-amber hover:underline">
                Zur Datenschutzerklärung
              </Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
