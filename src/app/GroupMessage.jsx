import { useState } from 'react';
import { CloseIcon } from '../components/CloseButton';
import { WhatsAppIcon } from '../components/WhatsApp';
import { readStorageJson, writeStorageJson } from '../lib/storage';
import { buildWhatsAppLink } from '../lib/whatsapp';
import { groupMessage } from './groupTexts';

const STORE_KEY = 'kongleague_gruppentext_weg';

/**
 * Im Admin-Tab an den passenden Tagen: öffnet WhatsApp mit dem fertigen Text, die Gruppe wählt man dort selbst.
 * Mit dem ✕ bleibt diese Nachricht auf diesem Gerät weg, die nächste erscheint wieder.
 */
export function GroupMessage({ activeSeason }) {
  const [dismissed, setDismissed] = useState(() => readStorageJson(STORE_KEY, null));
  const message = groupMessage(activeSeason);
  if (!message || message.id === dismissed) return null;
  const dismiss = () => {
    writeStorageJson(STORE_KEY, message.id);
    setDismissed(message.id);
  };
  return (
    <div className="flex items-stretch rounded-xl border border-[#24272D] bg-[#181A1E]">
      <a
        href={buildWhatsAppLink('', message.text)}
        target="_blank"
        rel="noopener noreferrer"
        className="flex min-w-0 flex-1 items-center gap-3 py-3.5 pl-4"
      >
        <WhatsAppIcon className="h-6 w-6 text-[#DE754B]" />
        <span className="min-w-0 flex-1">
          <b className="block text-sm font-bold text-[#F3F4F6]">{message.label}</b>
          <span className="mt-0.5 block text-xs text-[#9CA3AF]">Nachricht an die WhatsApp-Gruppe</span>
        </span>
      </a>
      <button
        type="button"
        onClick={dismiss}
        aria-label="Nachricht ausblenden"
        className="w-12 shrink-0 text-[#8E95A2] hover:text-[#F4ECC2]"
      >
        <CloseIcon className="mx-auto h-4 w-4" />
      </button>
    </div>
  );
}
