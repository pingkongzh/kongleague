// Datenschutzhinweis: kurz bei der Registrierung, ausführlich im Fenster
// hinter dem Link „Datenschutz“ dort.

import { SUPPORT_PHONE } from '../components/SupportButton';
import { CloseButton } from '../components/CloseButton';
import { formatPhone } from '../lib/phone';

const BLOCKS = [
  {
    title: 'Wer ist verantwortlich?',
    text: `PINGKONG, Wasserwerkstrasse 105, 8037 Zürich. Fragen an den Support per WhatsApp: ${formatPhone(SUPPORT_PHONE)}.`,
  },
  {
    title: 'Welche Daten speichern wir?',
    list: [
      'WhatsApp-Nummer (dein Login) und deinen PIN – verschlüsselt, niemand kann ihn lesen, auch die Admins nicht',
      'Nickname, Level und Profilbild',
      'Deine Teilnahme (angemeldet, pausiert, gesperrt), deine Ligen, Partien und Resultate',
      'Wann du dich registriert hast und zuletzt in der App warst',
      'Falls du Benachrichtigungen einschaltest: die Empfangsadresse deines Geräts, bis du sie ausschaltest oder dich abmeldest',
      'Fehlversuche beim Anmelden, für die Sperre nach 5 falschen PINs',
      'Falsche Club-Codes pro Internet-Anschluss, verschlüsselt und nur vorübergehend, für die Sperre nach 5 falschen Codes',
    ],
  },
  {
    title: 'Wofür?',
    text: 'Nur für die Liga: Ligen einteilen, Spielplan, Tabelle und Kontakt zwischen Gegnern. Keine SMS, keine Werbung, keine Tracking- oder Analyse-Tools.',
  },
  {
    title: 'Wer sieht was?',
    text: 'Alle angemeldeten Mitglieder sehen Nickname, Level, Profilbild, WhatsApp-Nummer, Ligen und Resultate – damit ihr Spiele abmachen könnt. Admins sehen zusätzlich den Status aller Mitglieder und wann jemand zuletzt in der App war, und können Angaben korrigieren.',
  },
  {
    title: 'Wo liegen die Daten?',
    text: 'Datenbank bei Supabase mit Servern in Zürich, die Webseite bei Vercel. Benachrichtigungen stellt der Dienst deines Handys oder Browsers zu (z. B. Apple oder Google), der Inhalt ist verschlüsselt. Diese Anbieter können Daten auch ausserhalb der Schweiz bearbeiten.',
  },
  {
    title: 'Wie lange?',
    text: 'Solange du in der Liga mitmachst. Resultate vergangener Monate bleiben erhalten, damit die Tabellen der anderen stimmen.',
  },
  {
    title: 'Deine Rechte',
    text: 'Du kannst jederzeit Auskunft verlangen, Angaben korrigieren oder dein Konto löschen lassen. Melde dich dafür beim Support oder bei einem Club-Admin.',
  },
];

/** Der ganze Hinweis, ohne Rahmen. */
function PrivacyContent() {
  return (
    <div className="space-y-3">
      {BLOCKS.map((b) => (
        <div key={b.title}>
          <div className="text-[13px] font-extrabold text-[#F4ECC2]">{b.title}</div>
          {b.text && <p className="m-0 mt-1 text-[13px] leading-normal text-[#C9CDD3]">{b.text}</p>}
          {b.list && (
            <ul className="m-0 mt-1 list-disc space-y-0.5 pl-4 text-[13px] leading-normal text-[#C9CDD3]">
              {b.list.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          )}
        </div>
      ))}
    </div>
  );
}

/** Fenster zum Link bei der Registrierung. */
export function PrivacyModal({ onClose }) {
  return (
    <div onClick={onClose} className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-3 sm:items-center">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Datenschutz"
        onClick={(e) => e.stopPropagation()}
        className="max-h-[88dvh] w-full max-w-md space-y-3 overflow-y-auto rounded-2xl border border-[#DE754B]/45 bg-[#14161A] p-4"
      >
        <div className="flex items-center justify-between">
          <h2 className="m-0 text-base font-extrabold text-[#F4ECC2]">Datenschutz</h2>
          <CloseButton onClick={onClose} />
        </div>
        <PrivacyContent />
      </div>
    </div>
  );
}
