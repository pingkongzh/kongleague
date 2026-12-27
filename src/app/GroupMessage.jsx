import { WhatsAppIcon } from '../components/WhatsApp';
import { buildWhatsAppLink } from '../lib/whatsapp';
import { groupMessage } from './groupTexts';

/** Im Admin-Tab an den passenden Tagen: öffnet WhatsApp mit dem fertigen Text, die Gruppe wählt man dort selbst. */
export function GroupMessage({ activeSeason }) {
  const message = groupMessage(activeSeason);
  if (!message) return null;
  return (
    <a
      href={buildWhatsAppLink('', message.text)}
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-center gap-3 rounded-xl border border-[#24272D] bg-[#181A1E] px-4 py-3.5"
    >
      <span className="min-w-0 flex-1">
        <b className="block text-sm font-bold text-[#F3F4F6]">{message.label}</b>
        <span className="mt-0.5 block text-xs text-[#9CA3AF]">Nachricht an die WhatsApp-Gruppe</span>
      </span>
      <WhatsAppIcon className="h-6 w-6 text-[#DE754B]" />
    </a>
  );
}
