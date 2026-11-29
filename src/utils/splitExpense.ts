import type { Expense } from '../types/expense';

const TOTAL_BASIS_POINTS = 10000;

/**
 * Splits an integer paise amount equally among the selected members.
 * Distributes remainder paise deterministically (+1 paise each) in the order of memberIds.
 */
export function splitEqually(
  amountPaise: number,
  memberIds: readonly string[],
): Record<string, number> {
  const result: Record<string, number> = {};
  const uniqueMemberIds = [...new Set(memberIds)];
  const count = uniqueMemberIds.length;
  if (count === 0) {
    return result;
  }

  const safeAmount = Math.trunc(amountPaise);
  const baseShare = Math.trunc(safeAmount / count);
  const remainder = safeAmount % count;

  for (let i = 0; i < count; i += 1) {
    const memberId = uniqueMemberIds[i];
    if (memberId !== undefined) {
      result[memberId] = baseShare + (i < remainder ? 1 : 0);
    }
  }

  return result;
}

/**
 * Returns exact paise shares directly as integers without floating-point arithmetic.
 */
export function splitExact(shares: Readonly<Record<string, number>>): Record<string, number> {
  const result: Record<string, number> = {};
  for (const [memberId, paise] of Object.entries(shares)) {
    result[memberId] = Math.trunc(paise);
  }
  return result;
}

/**
 * Converts percentage allocations (up to 2 decimal places) into exact integer paise shares
 * using deterministic largest-remainder (Hamilton) allocation so the sum equals amountPaise exactly.
 */
export function splitByPercentage(
  amountPaise: number,
  percentageShares: Readonly<Record<string, number>>,
): Record<string, number> {
  const entries = Object.entries(percentageShares);
  const result: Record<string, number> = {};

  if (entries.length === 0) {
    return result;
  }

  const safeAmount = Math.trunc(amountPaise);

  interface AllocationCandidate {
    memberId: string;
    index: number;
    floorShare: number;
    remainder: number;
  }

  const candidates: AllocationCandidate[] = [];
  let allocatedSum = 0;

  for (let i = 0; i < entries.length; i += 1) {
    const entry = entries[i];
    if (!entry) {
      continue;
    }
    const [memberId, pct] = entry;
    // Convert percentage (e.g. 33.33) to integer basis points (3333)
    const basisPoints = Math.round(pct * 100);
    const numerator = safeAmount * basisPoints;
    const floorShare = Math.trunc(numerator / TOTAL_BASIS_POINTS);
    const remainder = numerator % TOTAL_BASIS_POINTS;

    allocatedSum += floorShare;
    candidates.push({
      memberId,
      index: i,
      floorShare,
      remainder,
    });
  }

  let remainingPaise = safeAmount - allocatedSum;

  // Deterministic largest remainder: sort by remainder desc, then original insertion order asc
  const ranked = [...candidates].sort((a, b) => {
    if (b.remainder !== a.remainder) {
      return b.remainder - a.remainder;
    }
    return a.index - b.index;
  });

  const extraByMember: Record<string, number> = {};
  for (const candidate of ranked) {
    if (remainingPaise <= 0) {
      break;
    }
    extraByMember[candidate.memberId] = (extraByMember[candidate.memberId] ?? 0) + 1;
    remainingPaise -= 1;
  }

  for (const candidate of candidates) {
    const extra = extraByMember[candidate.memberId] ?? 0;
    result[candidate.memberId] = candidate.floorShare + extra;
  }

  return result;
}

/**
 * Calculates per-member paise shares owed for an expense based on its split type.
 */
export function calculateExpenseShares(expense: Expense): Record<string, number> {
  switch (expense.split.type) {
    case 'equal':
      return splitEqually(expense.amount, expense.split.memberIds);
    case 'exact':
      return splitExact(expense.split.shares);
    case 'percent':
      return splitByPercentage(expense.amount, expense.split.shares);
  }
}
