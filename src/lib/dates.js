import { GERMAN_MONTH_NAMES } from './constants';

export function getDaysRemainingInMonth() {
  const now = new Date();
  const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  return Math.max(0, lastDay - now.getDate());
}

export function getNextMonthLabel(currentLabel = 'November 2026') {
  const parts = String(currentLabel).trim().split(/\s+/);
  const monthIdx = GERMAN_MONTH_NAMES.findIndex(
    (m) => m.toLowerCase() === (parts[0] || '').toLowerCase()
  );
  const year = parseInt(parts[1], 10) || new Date().getFullYear();
  if (monthIdx === -1) return 'Dezember 2026';
  const nextIdx = (monthIdx + 1) % 12;
  const nextYear = monthIdx === 11 ? year + 1 : year;
  return `${GERMAN_MONTH_NAMES[nextIdx]} ${nextYear}`;
}
