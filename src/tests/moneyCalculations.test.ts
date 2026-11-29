import { describe, expect, it } from 'vitest';
import type { Expense } from '../types/expense';
import { calculateBalances } from '../utils/calculateBalances';
import { formatPaise, parseRupeesToPaise } from '../utils/formatCurrency';
import {
  calculateExpenseShares,
  splitByPercentage,
  splitEqually,
  splitExact,
} from '../utils/splitExpense';
import { getSampleExpenses, getSampleMembers } from '../utils/storage';

describe('Money calculations and formatting', () => {
  it('splits ₹100 (10000 paise) equally among 3 members deterministically', () => {
    const shares = splitEqually(10000, ['m1', 'm2', 'm3']);
    expect(shares).toEqual({
      m1: 3334,
      m2: 3333,
      m3: 3333,
    });
    expect(Object.values(shares).reduce((sum, v) => sum + v, 0)).toBe(10000);
  });

  it('splits evenly when divisible without remainder', () => {
    const shares = splitEqually(2400000, ['m1', 'm2', 'm3', 'm4', 'm5']);
    expect(shares).toEqual({
      m1: 480000,
      m2: 480000,
      m3: 480000,
      m4: 480000,
      m5: 480000,
    });
  });

  it('handles exact amount splits directly in integer paise', () => {
    const shares = splitExact({ m1: 50000, m2: 30000, m3: 20000 });
    expect(shares).toEqual({ m1: 50000, m2: 30000, m3: 20000 });
  });

  it('allocates percentage splits using deterministic largest-remainder without losing paise', () => {
    // ₹1,499.99 = 149999 paise split 33.33%, 33.33%, 33.34%
    const shares = splitByPercentage(149999, {
      m1: 33.33,
      m2: 33.33,
      m3: 33.34,
    });

    expect(shares).toEqual({
      m1: 49995,
      m2: 49995,
      m3: 50009,
    });
    expect(Object.values(shares).reduce((sum, v) => sum + v, 0)).toBe(149999);
  });

  it('handles unequal percentage splits accurately for odd paise totals', () => {
    const shares = splitByPercentage(10001, {
      m1: 50,
      m2: 25,
      m3: 25,
    });
    // 50% of 10001 = 5000.50 -> +1 remainder goes to m1 (rem 5000 vs 2500/2500)
    expect(shares).toEqual({
      m1: 5001,
      m2: 2500,
      m3: 2500,
    });
    expect(Object.values(shares).reduce((sum, v) => sum + v, 0)).toBe(10001);
  });

  it('calculates balances correctly when payer is not included in the split', () => {
    const members = getSampleMembers().slice(0, 3); // Aarav, Diya, Kabir
    const expenses: Expense[] = [
      {
        id: 'exp-1',
        description: 'Cab for Diya and Kabir',
        amount: 100000, // ₹1,000.00
        paidBy: 'm1',
        date: '2026-03-10',
        category: 'Travel',
        split: {
          type: 'equal',
          memberIds: ['m2', 'm3'],
        },
      },
    ];

    const balances = calculateBalances(members, expenses);
    expect(balances).toEqual([
      {
        memberId: 'm1',
        name: 'Aarav',
        totalPaid: 100000,
        totalOwed: 0,
        balance: 100000,
      },
      {
        memberId: 'm2',
        name: 'Diya',
        totalPaid: 0,
        totalOwed: 50000,
        balance: -50000,
      },
      {
        memberId: 'm3',
        name: 'Kabir',
        totalPaid: 0,
        totalOwed: 50000,
        balance: -50000,
      },
    ]);

    const netSum = balances.reduce((sum, item) => sum + item.balance, 0);
    expect(netSum).toBe(0);
  });

  it('maintains zero-sum balance integrity across all sample expenses and mixed splits', () => {
    const members = getSampleMembers();
    const expenses = getSampleExpenses();

    for (const expense of expenses) {
      const shares = calculateExpenseShares(expense);
      const shareSum = Object.values(shares).reduce((sum, s) => sum + s, 0);
      expect(shareSum).toBe(expense.amount);
    }

    const balances = calculateBalances(members, expenses);
    const totalBalance = balances.reduce((sum, b) => sum + b.balance, 0);
    expect(totalBalance).toBe(0);

    const aarav = balances.find((b) => b.memberId === 'm1');
    const diya = balances.find((b) => b.memberId === 'm2');
    const kabir = balances.find((b) => b.memberId === 'm3');
    const meera = balances.find((b) => b.memberId === 'm4');
    const rohan = balances.find((b) => b.memberId === 'm5');

    // Verify exact integer paise balances for sample dataset
    expect(aarav?.balance).toBe(1855420);
    expect(diya?.balance).toBe(-369578);
    expect(kabir?.balance).toBe(55408);
    expect(meera?.balance).toBe(-811250);
    expect(rohan?.balance).toBe(-730000);
  });

  it('formats paise using Indian numbering and parses decimal strings without float drift', () => {
    expect(formatPaise(100000)).toBe('₹1,000.00');
    expect(formatPaise(1000050)).toBe('₹10,000.50');
    expect(formatPaise(10000000)).toBe('₹1,00,000.00');
    expect(formatPaise(100000000)).toBe('₹10,00,000.00');

    expect(parseRupeesToPaise('19.99')).toBe(1999);
    expect(parseRupeesToPaise('1,250.50')).toBe(125050);
    expect(parseRupeesToPaise('10.123')).toBeNull();
  });
});
