import { WhatsAppIcon } from '../components/WhatsApp';

/** Link zu WhatsApp mit dem fertigen Einladungstext; dort wählt man selbst, wem man ihn schickt. */
function InviteLink({ href, className, children }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Club-Mitglieder per WhatsApp einladen"
      className={className}
    >
      {children}
    </a>
  );
}

/** Knopf „Einladen“ neben der Anzahl Leute. */
export function InviteButton({ href }) {
  return (
    <InviteLink
      href={href}
      className="ml-auto flex h-9 shrink-0 items-center gap-1.5 self-center rounded-full border border-[#DE754B]/60 px-3 text-xs font-bold text-[#DE754B] hover:border-[#DE754B]"
    >
      {/* Auf ganz schmalen Handys fehlt der Platz für das Zeichen */}
      <WhatsAppIcon className="h-3.5 w-3.5 max-[359px]:hidden" />
      Einladen
    </InviteLink>
  );
}

/** Freier Platz am Ende der Gesichter auf dem eigenen Niveau. */
export function InviteSeat({ href }) {
  return (
    <InviteLink href={href} className="flex min-w-0 flex-col items-center text-[#DE754B]">
      <span className="flex h-[52px] w-[52px] items-center justify-center rounded-full border-[1.5px] border-dashed border-[#DE754B]">
        <svg width="18" height="18" viewBox="0 0 12 12" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
          <path d="M6 1v10M1 6h10" />
        </svg>
      </span>
      <span className="mt-1.5 text-xs leading-tight font-bold">Einladen</span>
    </InviteLink>
  );
}
