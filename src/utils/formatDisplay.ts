import type { ExpenseSplit } from '../types/expense';

export function formatDisplayDate(dateStr: string): string {
  const parts = dateStr.split('-');
  if (parts.length !== 3) {
    return dateStr;
  }
  const year = Number.parseInt(parts[0] ?? '', 10);
  const month = Number.parseInt(parts[1] ?? '', 10);
  const day = Number.parseInt(parts[2] ?? '', 10);
  const dateObj = new Date(year, month - 1, day);
  if (Number.isNaN(dateObj.getTime())) {
    return dateStr;
  }
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(dateObj);
}

function formatPeopleCount(count: number): string {
  return count === 1 ? '1 person' : `${String(count)} people`;
}

export function formatSplitLabel(split: ExpenseSplit): string {
  switch (split.type) {
    case 'equal':
      return `Equally, ${formatPeopleCount(split.memberIds.length)}`;
    case 'exact': {
      const participants = Object.values(split.shares).filter((v) => v > 0).length;
      const count = participants > 0 ? participants : Object.keys(split.shares).length;
      return `Exact amounts, ${formatPeopleCount(count)}`;
    }
    case 'percent': {
      const participants = Object.values(split.shares).filter((v) => v > 0).length;
      const count = participants > 0 ? participants : Object.keys(split.shares).length;
      return `Percentages, ${formatPeopleCount(count)}`;
    }
  }
}

export function getTimeGreeting(date: Date = new Date()): string {
  const hour = date.getHours();
  if (hour < 12) {
    return 'Good morning';
  }
  if (hour < 17) {
    return 'Good afternoon';
  }
  return 'Good evening';
}

const AVATAR_TONES = [
  'avatar-tone-indigo',
  'avatar-tone-emerald',
  'avatar-tone-amber',
  'avatar-tone-rose',
  'avatar-tone-sky',
];

export function getAvatarTone(memberId: string): string {
  let hash = 0;
  for (let i = 0; i < memberId.length; i += 1) {
    hash = (hash * 31 + memberId.charCodeAt(i)) % AVATAR_TONES.length;
  }
  return AVATAR_TONES[hash] ?? 'avatar-tone-indigo';
}
