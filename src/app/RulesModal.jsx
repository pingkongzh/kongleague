// „So funktioniert die Liga“ – alle Regeln der Monatsliga auf einen Blick.
// Gleicher Stand wie src/rules und die Datenbank (Fristen, Sperre, Auf-/Abstieg).

function Section({ title, children }) {
  return (
    <section className="space-y-1.5">
      <h3 className="text-xs font-black tracking-wide text-[#DE754B] uppercase">{title}</h3>
      <div className="space-y-1.5 text-xs leading-relaxed text-[#E5E7EB]">{children}</div>
    </section>
  );
}

function Points({ items }) {
  return (
    <ul className="space-y-1">
      {items.map((item) => (
        <li key={typeof item === 'string' ? item : item.key} className="flex gap-2">
          <span className="text-[#DE754B]">•</span>
          <span>{item.text ?? item}</span>
        </li>
      ))}
    </ul>
  );
}

const DEADLINES = [
  { when: 'ab dem 20.', what: 'Planung für den nächsten Monat beginnt (Banner in der App)' },
  { when: 'vorletzter Tag, 20:00', what: 'An- und Abmelden für den nächsten Monat schliesst' },
  { when: 'letzter Tag, 22:00', what: 'Resultate und Korrekturen schliessen' },
  { when: '1., 00:00', what: 'Monatswechsel: neue Ligen und neuer Spielplan' },
];

const RANKING = ['Punkte', 'gespielte Partien', 'Satzdifferenz', 'gewonnene Sätze', 'direkte Begegnung', 'Los'];

export function RulesModal({ onClose }) {
  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-3 sm:items-center"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[88dvh] w-full max-w-md space-y-4 overflow-y-auto rounded-2xl border border-[#DE754B]/45 bg-[#14161A] p-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-black text-[#F4ECC2]">So funktioniert die Liga</h2>
            <p className="mt-0.5 text-xs text-[#8E95A2]">
              Die freiwillige Monatsliga des Clubs: jeden Monat neue Gruppen, Auf- und Abstieg.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Schliessen"
            className="shrink-0 rounded-lg bg-[#202329] px-2.5 py-1 text-xs font-bold text-[#9CA3AF] hover:text-[#F4ECC2]"
          >
            ✕
          </button>
        </div>

        <Section title="Ligen und Spiele">
          <Points
            items={[
              'Jeden Kalendermonat spielst du in einer Liga mit 3–5 Spielern, jeder gegen jeden.',
              'Termine machst du selbst mit deinen Gegnern ab, am einfachsten per WhatsApp-Knopf.',
              'Gespielt wird Best-of-5: 3:0, 3:1 oder 3:2. Ein Sieg gibt 2 Punkte, eine Niederlage 0.',
            ]}
          />
        </Section>

        <Section title="Resultate">
          <Points
            items={[
              'Einer der beiden Spieler trägt das Resultat ein.',
              'Der Gegner kann es 24 Stunden lang korrigieren. Danach kann er es bis zur Resultatsperre anfechten. Wird ein Resultat in den letzten 24 Stunden vor der Resultatsperre eingetragen, ist beides sofort möglich.',
              'Bei einer Anfechtung entscheidet ein Admin; danach ist die Partie abgeschlossen. Bis zum Entscheid zählt das eingetragene Resultat, auch für die Einteilung des nächsten Monats.',
            ]}
          />
        </Section>

        <Section title="Tabelle">
          <p>Die Rangfolge in der Liga:</p>
          <ol className="flex flex-wrap items-center gap-1 text-[11px]">
            {RANKING.map((r, i) => (
              <li key={r} className="flex items-center gap-1">
                {i > 0 && <span className="text-[#6B7280]">→</span>}
                <span className="rounded bg-[#202329] px-1.5 py-0.5 font-bold text-[#F4ECC2]">
                  {i + 1}. {r}
                </span>
              </li>
            ))}
          </ol>
        </Section>

        <Section title="Pflichtspiele">
          <p>
            Pflicht sind alle möglichen Spiele minus eines: in einer 3er-Liga <strong>1</strong>, in
            einer 4er-Liga <strong>2</strong>, in einer 5er-Liga <strong>3</strong>. In der Tabelle
            steht neben jedem Spieler, wie viele Spiele er von den möglichen gespielt hat; orange heisst,
            die Pflichtspiele fehlen noch.
          </p>
        </Section>

        <Section title="Auf- und Abstieg">
          <Points
            items={[
              'Am Monatsende tauscht an jeder Ligagrenze der Erste der unteren Liga mit dem Letzten der oberen.',
              'Aufsteigen kann nur, wer seine Pflichtspiele erreicht hat. Sonst steigt der Nächstplatzierte auf.',
              'Der Letzte der oberen Liga steigt immer ab, auch wenn niemand aufsteigt.',
              'Danach werden die Ligen auf 3–5 Spieler ausgeglichen. Unter 3 Anmeldungen gibt es keine Liga.',
            ]}
          />
        </Section>

        <Section title="Pausieren und Sperre">
          <Points
            items={[
              'Pausieren: Du kannst dich für den nächsten Monat abmelden und später wieder anmelden.',
              'Gesperrt: Wer seine Pflichtspiele nicht erreicht, setzt den nächsten Monat aus. Mit einem Klick im Monats-Tab meldest du dich für den Monat danach wieder an.',
              'Beides geht bis zum vorletzten Tag des Monats um 20:00. Danach steht der Kader fest.',
            ]}
          />
        </Section>

        <Section title="Fristen (Schweizer Zeit)">
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5">
            {DEADLINES.map((d) => (
              <div key={d.when} className="contents">
                <dt className="font-bold whitespace-nowrap text-[#F4ECC2]">{d.when}</dt>
                <dd className="text-[#D1D5DB]">{d.what}</dd>
              </div>
            ))}
          </dl>
        </Section>

        <Section title="Neu dabei">
          <Points
            items={[
              'Wer sich registriert, steigt ab dem nächsten Monat ein, nicht mitten im Monat.',
              'Die Startliga richtet sich nach deinem Level: Hobby, D-Niveau und D1–D5 starten in der untersten Liga, C, B und A in Liga 2.',
              'Wer nach einer Pause oder Sperre zurückkommt, wird ebenfalls nach Level eingeteilt.',
            ]}
          />
        </Section>

        <button
          type="button"
          onClick={onClose}
          className="w-full rounded-xl bg-[#DE754B] py-2.5 text-xs font-black text-[#060708]"
        >
          Verstanden
        </button>
      </div>
    </div>
  );
}
