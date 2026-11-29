import type { MemberBalance } from '../types/expense';

export interface SettlementSuggestion {
  fromMemberId: string;
  fromName: string;
  toMemberId: string;
  toName: string;
  amountPaise: number;
}

interface ParticipantAmount {
  memberId: string;
  name: string;
  remaining: number;
}

/**
 * Computes a simplified list of suggested payments in integer paise
 * that would settle all positive and negative member balances.
 * Does not mutate input balances or expense records.
 */
export function calculateSettlements(
  balances: readonly MemberBalance[],
): SettlementSuggestion[] {
  const creditors: ParticipantAmount[] = [];
  const debtors: ParticipantAmount[] = [];

  for (const item of balances) {
    const net = Math.trunc(item.balance);
    if (net > 0) {
      creditors.push({
        memberId: item.memberId,
        name: item.name,
        remaining: net,
      });
    } else if (net < 0) {
      debtors.push({
        memberId: item.memberId,
        name: item.name,
        remaining: -net,
      });
    }
  }

  creditors.sort((a, b) => {
    if (b.remaining !== a.remaining) {
      return b.remaining - a.remaining;
    }
    return a.memberId.localeCompare(b.memberId);
  });

  debtors.sort((a, b) => {
    if (b.remaining !== a.remaining) {
      return b.remaining - a.remaining;
    }
    return a.memberId.localeCompare(b.memberId);
  });

  const suggestions: SettlementSuggestion[] = [];
  let creditorIdx = 0;
  let debtorIdx = 0;

  while (creditorIdx < creditors.length && debtorIdx < debtors.length) {
    const creditor = creditors[creditorIdx];
    const debtor = debtors[debtorIdx];
    if (!creditor || !debtor) {
      break;
    }

    const transferPaise = Math.min(creditor.remaining, debtor.remaining);
    if (transferPaise > 0) {
      suggestions.push({
        fromMemberId: debtor.memberId,
        fromName: debtor.name,
        toMemberId: creditor.memberId,
        toName: creditor.name,
        amountPaise: transferPaise,
      });
    }

    creditor.remaining -= transferPaise;
    debtor.remaining -= transferPaise;

    if (creditor.remaining === 0) {
      creditorIdx += 1;
    }
    if (debtor.remaining === 0) {
      debtorIdx += 1;
    }
  }

  return suggestions;
}
