import { PlayerAvatar } from '../components/PlayerAvatar';
import { WhatsAppIcon } from '../components/WhatsApp';
import { buildWhatsAppLink } from '../lib/whatsapp';
import { inviteText } from './invite';

const FACES = 2;

/**
 * „Wer fehlt noch?“ – Gesichter von Leuten, die dabei sind, und daneben ein freier Platz.
 * Öffnet WhatsApp mit dem fertigen Einladungstext; dort wählt man selbst, wem man ihn schickt.
 */
export function InviteButton({ people, registered, season, nextMonth }) {
  // Wer ein Profilbild hat, kommt zuerst
  const faces = [...people].sort((a, b) => Boolean(b.avatarUrl) - Boolean(a.avatarUrl)).slice(0, FACES);
  return (
    <a
      href={buildWhatsAppLink('', inviteText({ registered, season, nextMonth }))}
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-center gap-3 rounded-xl border border-[#24272D] bg-[#131417] p-3 hover:border-[#DE754B]/60"
    >
      <span aria-hidden="true" className="flex shrink-0 -space-x-2.5">
        {faces.map((p) => (
          // Auf ganz schmalen Handys bleibt nur der freie Platz
          <span key={p.id} className="rounded-full ring-2 ring-[#131417] max-[359px]:hidden">
            <PlayerAvatar player={p} sizeClass="h-9 w-9 text-xs" />
          </span>
        ))}
        <span className="relative flex h-9 w-9 items-center justify-center rounded-full border-[1.5px] border-dashed border-[#DE754B] bg-[#291711] text-[#DE754B] ring-2 ring-[#131417]">
          <svg width="12" height="12" viewBox="0 0 12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M6 1v10M1 6h10" />
          </svg>
        </span>
      </span>
      <span className="min-w-0 flex-1">
        <b className="block text-[15px] leading-tight font-black text-[#F4ECC2]">Wer fehlt noch?</b>
        <span className="mt-0.5 block text-xs text-[#9CA3AF]">Club-Mitglieder einladen</span>
      </span>
      <WhatsAppIcon className="h-5 w-5 text-[#DE754B]" />
    </a>
  );
}
