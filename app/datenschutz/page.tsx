import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Datenschutzerklärung — GM-CUTZ",
  description: "Informationen zur Verarbeitung personenbezogener Daten bei GM-CUTZ.",
};

export default function DatenschutzPage() {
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
            Datenschutzerklärung
          </h1>
          <p className="mt-3 text-xs text-muted">
            Hinweis: Bitte ergänze vor dem endgültigen Livegang die markierten
            Platzhalter (<span className="font-mono text-amber">[...]</span>) mit
            den vollständigen Kontaktdaten des Studio-Inhabers.
          </p>

          <div className="mt-8 space-y-8 text-sm leading-relaxed text-muted">
            <section>
              <h2 className="text-base font-bold text-warm">
                1. Verantwortlicher
              </h2>
              <p className="mt-2">
                Verantwortlich für die Datenverarbeitung auf dieser Website im
                Sinne der Datenschutz-Grundverordnung (DSGVO) ist:
              </p>
              <div className="mt-3 rounded-2xl border border-white/10 bg-matte/70 p-4 text-xs text-warm/90">
                <p className="font-bold">GM-CUTZ</p>
                <p className="mt-1">[Vor- und Nachname des Inhabers]</p>
                <p>[Straße und Hausnummer]</p>
                <p>[PLZ und Ort]</p>
                <p className="mt-2">
                  E-Mail:{" "}
                  <a
                    href="mailto:gmcutzz774@gmail.com"
                    className="text-amber hover:underline"
                  >
                    gmcutzz774@gmail.com
                  </a>
                </p>
              </div>
            </section>

            <section>
              <h2 className="text-base font-bold text-warm">
                2. Überblick &amp; Cookies
              </h2>
              <p className="mt-2">
                Diese Website dient ausschließlich der Online-Terminbuchung. Wir
                setzen <strong className="text-warm">keine</strong> Tracking-,
                Analyse- oder Werbe-Cookies und keine externen Marketing-Pixel
                ein. Es findet kein Profiling statt.
              </p>
            </section>

            <section>
              <h2 className="text-base font-bold text-warm">
                3. Hosting &amp; Server-Logfiles
              </h2>
              <p className="mt-2">
                Diese Website wird über einen externen Hosting-Anbieter
                bereitgestellt (z. B. Vercel Inc., 440 N Barranca Ave #4133,
                Covina, CA 91723, USA). Beim Aufruf der Seite werden technisch
                erforderliche Zugriffsdaten (z. B. IP-Adresse, Datum und Uhrzeit
                des Abrufs, Browsertyp, Referrer-URL) verarbeitet, um den
                sicheren Betrieb und Schutz vor Missbrauch (z. B. Spam-Abwehr /
                Rate-Limiting) zu gewährleisten.
              </p>
              <p className="mt-2">
                Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO (berechtigtes
                Interesse an einem sicheren und stabilen Betrieb). Soweit Daten
                in die USA übermittelt werden, erfolgt dies auf Grundlage
                entsprechender Garantien (EU-Standardvertragsklauseln bzw.
                EU-U.S. Data Privacy Framework, sofern der Anbieter zertifiziert
                ist).
              </p>
            </section>

            <section>
              <h2 className="text-base font-bold text-warm">
                4. Datenverarbeitung bei der Online-Terminbuchung
              </h2>
              <p className="mt-2">
                Wenn du über unser Buchungsformular einen Termin reservierst,
                verarbeiten wir folgende Angaben:
              </p>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-warm/90">
                <li>Vor- und Nachname</li>
                <li>E-Mail-Adresse</li>
                <li>Mobilnummer / WhatsApp-Nummer</li>
                <li>Gewählter Service und optionale Extras</li>
                <li>Wunschdatum und Uhrzeit</li>
                <li>Optionale Notiz / besondere Wünsche</li>
              </ul>
              <p className="mt-3">
                <strong className="text-warm">Zweck:</strong> Durchführung,
                Verwaltung und Bestätigung deines Termins (inklusive Versand
                einer <span className="font-mono text-xs">.ics</span>
                -Kalenderdatei per E-Mail) sowie etwaige Rückfragen bei
                Änderungen oder Verspätungen.
              </p>
              <p className="mt-2">
                <strong className="text-warm">Rechtsgrundlage:</strong> Art. 6
                Abs. 1 lit. b DSGVO (Vertragserfüllung bzw. vorvertragliche
                Maßnahmen).
              </p>
            </section>

            <section>
              <h2 className="text-base font-bold text-warm">
                5. Eingesetzte Dienstleister (Datenbank &amp; E-Mail-Versand)
              </h2>
              <ul className="mt-2 space-y-3">
                <li className="rounded-2xl border border-white/8 bg-matte/60 p-4">
                  <p className="font-semibold text-warm">
                    Datenbank: Neon PostgreSQL
                  </p>
                  <p className="mt-1 text-xs">
                    Zur Speicherung der Terminbuchungen und Synchronisation mit
                    unserem internen Termin-Dashboard werden die Buchungsdaten
                    in einer verschlüsselten PostgreSQL-Datenbank (Neon Inc.)
                    gespeichert. [Optional: Server-Region angeben, z. B. EU
                    Frankfurt.]
                  </p>
                </li>
                <li className="rounded-2xl border border-white/8 bg-matte/60 p-4">
                  <p className="font-semibold text-warm">
                    E-Mail-Versand: Google Gmail (SMTP)
                  </p>
                  <p className="mt-1 text-xs">
                    Für den Versand der automatischen Terminbestätigung an dich
                    sowie der Benachrichtigung an das Studio nutzen wir Gmail
                    (Google Ireland Limited, Gordon House, Barrow Street, Dublin
                    4, Irland). Übermittelt werden ausschließlich die für den
                    Termin erforderlichen Angaben.
                  </p>
                </li>
              </ul>
            </section>

            <section>
              <h2 className="text-base font-bold text-warm">
                6. Speicherdauer
              </h2>
              <p className="mt-2">
                Wir speichern deine Buchungsdaten nur so lange, wie es für die
                Durchführung des Termins, die Terminverwaltung sowie etwaige
                gesetzliche Aufbewahrungspflichten erforderlich ist. Auf Wunsch
                löschen wir deine personenbezogenen Daten unverzüglich, sofern
                keine gesetzlichen Pflichten entgegenstehen.
              </p>
            </section>

            <section>
              <h2 className="text-base font-bold text-warm">
                7. Deine Rechte nach der DSGVO
              </h2>
              <p className="mt-2">
                Du hast jederzeit das Recht auf:
              </p>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-warm/90">
                <li>Auskunft über deine gespeicherten Daten (Art. 15 DSGVO)</li>
                <li>Berichtigung unrichtiger Daten (Art. 16 DSGVO)</li>
                <li>Löschung deiner Daten (Art. 17 DSGVO)</li>
                <li>Einschränkung der Verarbeitung (Art. 18 DSGVO)</li>
                <li>Datenübertragbarkeit (Art. 20 DSGVO)</li>
                <li>
                  Widerspruch gegen die Verarbeitung (Art. 21 DSGVO)
                </li>
                <li>
                  Beschwerde bei einer Datenschutz-Aufsichtsbehörde (Art. 77
                  DSGVO)
                </li>
              </ul>
              <p className="mt-3">
                Zur Wahrnehmung deiner Rechte genügt eine kurze E-Mail an{" "}
                <a
                  href="mailto:gmcutzz774@gmail.com"
                  className="text-amber hover:underline"
                >
                  gmcutzz774@gmail.com
                </a>
                .
              </p>
            </section>

            <section>
              <h2 className="text-base font-bold text-warm">
                8. SSL- bzw. TLS-Verschlüsselung
              </h2>
              <p className="mt-2">
                Diese Seite nutzt aus Sicherheitsgründen und zum Schutz der
                Übertragung vertraulicher Buchungsdaten eine SSL- bzw.
                TLS-Verschlüsselung.
              </p>
            </section>

            <p className="border-t border-white/10 pt-6 text-[11px] text-muted/70">
              Stand: Dezember 2026 · Diese Seite ersetzt keine individuelle
              Rechtsberatung.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
