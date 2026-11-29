import { describe, expect, it } from 'vitest';
import type { MemberBalance } from '../types/expense';
import { calculateBalances } from '../utils/calculateBalances';
import { calculateSettlements } from '../utils/settlements';
import { getSampleExpenses, getSampleMembers } from '../utils/storage';

describe('Settlement suggestions algorithm', () => {
  it('computes exact simplified payments for basic debtor-creditor balances', () => {
    const balances: MemberBalance[] = [
      {
        memberId: 'm1',
        name: 'Aarav',
        totalPaid: 50000,
        totalOwed: 0,
        balance: 50000,
      },
      {
        memberId: 'm2',
        name: 'Diya',
        totalPaid: 0,
        totalOwed: 30000,
        balance: -30000,
      },
      {
        memberId: 'm3',
        name: 'Kabir',
        totalPaid: 0,
        totalOwed: 20000,
        balance: -20000,
      },
    ];

    const settlements = calculateSettlements(balances);
    expect(settlements).toEqual([
      {
        fromMemberId: 'm2',
        fromName: 'Diya',
        toMemberId: 'm1',
        toName: 'Aarav',
        amountPaise: 30000,
      },
      {
        fromMemberId: 'm3',
        fromName: 'Kabir',
        toMemberId: 'm1',
        toName: 'Aarav',
        amountPaise: 20000,
      },
    ]);
  });

  it('returns an empty list when all members are settled up', () => {
    const balances: MemberBalance[] = [
      { memberId: 'm1', name: 'Aarav', totalPaid: 10000, totalOwed: 10000, balance: 0 },
      { memberId: 'm2', name: 'Diya', totalPaid: 0, totalOwed: 0, balance: 0 },
    ];

    expect(calculateSettlements(balances)).toEqual([]);
  });

  it('reconciles all positive and negative balances to zero on sample dataset without mutating inputs', () => {
    const balances = calculateBalances(getSampleMembers(), getSampleExpenses());
    const snapshot = structuredClone(balances);

    const settlements = calculateSettlements(balances);

    // Input balances must not be mutated
    expect(balances).toEqual(snapshot);

    // Total transferred equals total positive balances
    const totalPositive = balances
      .filter((b) => b.balance > 0)
      .reduce((sum, b) => sum + b.balance, 0);
    const totalSettled = settlements.reduce(
      (sum, s) => sum + s.amountPaise,
      0,
    );
    expect(totalSettled).toBe(totalPositive);

    // Applying settlements zeroes out every member balance
    const netByMember = new Map(balances.map((b) => [b.memberId, b.balance]));
    for (const s of settlements) {
      netByMember.set(
        s.fromMemberId,
        (netByMember.get(s.fromMemberId) ?? 0) + s.amountPaise,
      );
      netByMember.set(
        s.toMemberId,
        (netByMember.get(s.toMemberId) ?? 0) - s.amountPaise,
      );
    }

    for (const remaining of netByMember.values()) {
      expect(remaining).toBe(0);
    }
  });
});
