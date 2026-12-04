import { DAYS_OF_WEEK, FUNNY_NICKNAME_TEMPLATES, LANGUAGE_OPTIONS, STT_LEVEL_OPTIONS } from './constants';

export const getLanguageShortLabel = (lang) => {
  const found = LANGUAGE_OPTIONS.find((opt) => opt.value === lang);
  return found ? found.shortLabel : 'DE';
};

export const getSttRankValue = (sttClass) => {
  const found = STT_LEVEL_OPTIONS.find((opt) => opt.value === sttClass);
  return found ? found.rank : 15;
};

export const getInitials = (player) => {
  if (!player) return '?';
  const f = (player.firstName || player.nickname || '?')[0] || '';
  const l = (player.lastName || '')[0] || '';
  return (f + l).toUpperCase();
};

export function generateFunnyNickname(firstName = '', currentNickname = '') {
  const cleanFirst = firstName.trim().replace(/[^a-zA-ZäöüÄÖÜß-]/g, '');
  const personalTemplates = cleanFirst
    ? [
        `Topspin${cleanFirst}`,
        `Schmetter${cleanFirst}`,
        `Netzroller${cleanFirst}`,
        `Spin${cleanFirst}`,
        `Kanten${cleanFirst}`,
        `Super${cleanFirst}`,
      ]
    : [];

  const pool = [...personalTemplates, ...FUNNY_NICKNAME_TEMPLATES].filter(
    (name) => name.toLowerCase() !== currentNickname.trim().toLowerCase()
  );

  return pool[Math.floor(Math.random() * pool.length)] || 'TopspinTorpedo';
}

export function getNormalizedHallSchedule(player) {
  if (
    player?.hallSchedule &&
    typeof player.hallSchedule === 'object' &&
    Object.keys(player.hallSchedule).length > 0
  ) {
    return player.hallSchedule;
  }
  const legacyDays = player?.typicalHallDays || [];
  const schedule = {};
  legacyDays.forEach((d) => {
    schedule[d] = ['Abend'];
  });
  return schedule;
}

export function formatHallScheduleSummary(player) {
  const schedule = getNormalizedHallSchedule(player);
  const parts = [];
  DAYS_OF_WEEK.forEach((d) => {
    const slots = schedule[d];
    if (Array.isArray(slots) && slots.length > 0) {
      parts.push(`${d} (${slots.join(', ')})`);
    }
  });
  return parts.join(' · ');
}
