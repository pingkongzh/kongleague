import { useEffect, useState } from 'react';
import { getClubCode } from '../backend/auth';
import { WhatsAppIcon } from '../components/WhatsApp';
import { buildWhatsAppLink } from '../lib/whatsapp';
import { inviteText } from './invite';

/** Öffnet WhatsApp mit dem fertigen Einladungstext; dort wählt man selbst, wem man ihn schickt. */
export function InviteButton({ registered, season, nextMonth }) {
  const [clubCode, setClubCode] = useState('');
  useEffect(() => {
    let current = true;
    // Ohne Code (z. B. offline) bleibt der Text ohne Code brauchbar
    getClubCode()
      .then((code) => current && setClubCode(code || ''))
      .catch(() => {});
    return () => {
      current = false;
    };
  }, []);
  return (
    <a
      href={buildWhatsAppLink('', inviteText({ registered, season, nextMonth, clubCode }))}
      target="_blank"
      rel="noopener noreferrer"
      className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#24272D] text-sm font-bold text-[#DE754B] hover:border-[#DE754B]"
    >
      <WhatsAppIcon className="h-4 w-4" />
      Leute einladen
    </a>
  );
}
