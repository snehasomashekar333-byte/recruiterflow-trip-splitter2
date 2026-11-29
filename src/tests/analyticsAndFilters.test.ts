import { describe, expect, it } from 'vitest';
import {
  computeCategoryBreakdown,
  computeFinancialOverview,
  computeHighestExpenses,
  computeMemberStats,
} from '../utils/analytics';
import { escapeCsvField, formatExpensesCsv } from '../utils/exportCsv';
import {
  DEFAULT_EXPENSE_FILTERS,
  filterAndSortExpenses,
} from '../utils/filterExpenses';
import { getSampleExpenses, getSampleMembers } from '../utils/storage';

const members = getSampleMembers();
const expenses = getSampleExpenses();

describe('Analytics, filtering, member stats, and CSV export utilities', () => {
  it('computes financial overview dynamically in integer paise', () => {
    const overview = computeFinancialOverview(expenses);
    expect(overview.totalPaise).toBe(4224999);
    expect(overview.transactionCount).toBe(6);
    expect(overview.highestExpense?.description).toBe('Villa booking');
    expect(overview.highestExpense?.amount).toBe(2400000);
    expect(overview.averagePaise).toBe(704167);

    const emptyOverview = computeFinancialOverview([]);
    expect(emptyOverview).toEqual({
      totalPaise: 0,
      transactionCount: 0,
      highestExpense: null,
      averagePaise: 0,
    });
  });

  it('computes category breakdown and top 5 highest expenses', () => {
    const breakdown = computeCategoryBreakdown(expenses);
    const totalFromCategories = breakdown.reduce(
      (sum, item) => sum + item.totalPaise,
      0,
    );
    expect(totalFromCategories).toBe(4224999);

    const stay = breakdown.find((c) => c.category === 'Stay');
    expect(stay?.totalPaise).toBe(2400000);
    expect(stay?.count).toBe(1);

    const highest = computeHighestExpenses(expenses, 5);
    expect(highest).toHaveLength(5);
    expect(highest[0]?.description).toBe('Villa booking');
    expect(highest[4]?.description).toBe('Airport cab');
  });

  it('derives accurate member statistics and history from expenses', () => {
    const stats = computeMemberStats(members, expenses);
    const aarav = stats.find((m) => m.memberId === 'm1');
    const rohan = stats.find((m) => m.memberId === 'm5');

    expect(aarav?.totalPaid).toBe(2549999);
    expect(aarav?.paidCount).toBe(2);
    expect(aarav?.participatedCount).toBe(5);
    expect(aarav?.categories).toContain('Stay');

    expect(rohan?.totalPaid).toBe(200000);
    expect(rohan?.participatedCount).toBe(3);
  });

  it('searches, filters by payer and date range, and sorts expenses accurately', () => {
    const bySearch = filterAndSortExpenses(expenses, members, {
      ...DEFAULT_EXPENSE_FILTERS,
      searchQuery: 'scuba',
    });
    expect(bySearch.map((e) => e.id)).toEqual(['e3']);

    const byMemberSearch = filterAndSortExpenses(expenses, members, {
      ...DEFAULT_EXPENSE_FILTERS,
      searchQuery: 'rohan',
    });
    expect(byMemberSearch.map((e) => e.id)).toEqual(['e4', 'e3', 'e1']);

    const byDateAndPayer = filterAndSortExpenses(expenses, members, {
      ...DEFAULT_EXPENSE_FILTERS,
      paidBy: 'm1',
      dateFrom: '2026-03-14',
      dateTo: '2026-03-16',
    });
    expect(byDateAndPayer.map((e) => e.id)).toEqual(['e6']);

    const highestFirst = filterAndSortExpenses(expenses, members, {
      ...DEFAULT_EXPENSE_FILTERS,
      sortBy: 'highest',
    });
    expect(highestFirst[0]?.id).toBe('e1');
    expect(highestFirst[highestFirst.length - 1]?.id).toBe('e5');

    const lowestFirst = filterAndSortExpenses(expenses, members, {
      ...DEFAULT_EXPENSE_FILTERS,
      sortBy: 'lowest',
    });
    expect(lowestFirst[0]?.id).toBe('e5');
  });

  it('formats CSV output with safe escaping and plain rupee amounts', () => {
    expect(escapeCsvField('Dinner, "Beach"')).toBe('"Dinner, ""Beach"""');
    expect(escapeCsvField('=SUM(A1:A2)')).toBe("'=SUM(A1:A2)");

    const csv = formatExpensesCsv(expenses.slice(0, 2), members);
    const lines = csv.split('\n');
    expect(lines[0]).toBe(
      'Date,Description,Category,Paid By,Amount (INR),Split Type,Participating Members',
    );
    expect(lines[1]).toBe(
      '2026-03-12,Villa booking,Stay,Aarav,24000.00,Equal,"Aarav, Diya, Kabir, Meera, Rohan"',
    );
  });
});
