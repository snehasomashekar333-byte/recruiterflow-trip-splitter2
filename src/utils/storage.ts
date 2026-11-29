import sampleData from '../data/sample-data.json';
import {
  EXPENSE_CATEGORIES,
  type Expense,
  type ExpenseCategory,
  type ExpenseSplit,
  type Member,
} from '../types/expense';

export const EXPENSES_STORAGE_KEY = 'trip_splitter_expenses_v1';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isExpenseCategory(value: unknown): value is ExpenseCategory {
  return (
    typeof value === 'string' &&
    (EXPENSE_CATEGORIES as readonly string[]).includes(value)
  );
}

function isValidSplit(value: unknown, expenseAmount: number): value is ExpenseSplit {
  if (!isRecord(value)) {
    return false;
  }

  if (value['type'] === 'equal') {
    const memberIds = value['memberIds'];
    return (
      Array.isArray(memberIds) &&
      memberIds.length > 0 &&
      memberIds.every((id) => typeof id === 'string' && id.length > 0)
    );
  }

  if (value['type'] === 'exact') {
    const shares = value['shares'];
    if (!isRecord(shares)) {
      return false;
    }
    const entries = Object.entries(shares);
    if (entries.length === 0) {
      return false;
    }
    let totalExact = 0;
    for (const [memberId, amount] of entries) {
      if (
        typeof memberId !== 'string' ||
        memberId.length === 0 ||
        typeof amount !== 'number' ||
        !Number.isInteger(amount) ||
        amount < 0
      ) {
        return false;
      }
      totalExact += amount;
    }
    return totalExact === expenseAmount;
  }

  if (value['type'] === 'percent') {
    const shares = value['shares'];
    if (!isRecord(shares)) {
      return false;
    }
    const entries = Object.entries(shares);
    if (entries.length === 0) {
      return false;
    }
    let totalBps = 0;
    for (const [memberId, pct] of entries) {
      if (
        typeof memberId !== 'string' ||
        memberId.length === 0 ||
        typeof pct !== 'number' ||
        !Number.isFinite(pct) ||
        pct < 0 ||
        pct > 100
      ) {
        return false;
      }
      totalBps += Math.round(pct * 100);
    }
    return totalBps === 10000;
  }

  return false;
}

function isValidExpense(value: unknown): value is Expense {
  if (!isRecord(value)) {
    return false;
  }

  const amount = value['amount'];
  if (
    typeof amount !== 'number' ||
    !Number.isInteger(amount) ||
    amount <= 0 ||
    amount > 100_000_000
  ) {
    return false;
  }

  return (
    typeof value['id'] === 'string' &&
    value['id'].length > 0 &&
    typeof value['description'] === 'string' &&
    value['description'].trim().length > 0 &&
    value['description'].trim().length <= 60 &&
    typeof value['paidBy'] === 'string' &&
    value['paidBy'].length > 0 &&
    typeof value['date'] === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(value['date']) &&
    isExpenseCategory(value['category']) &&
    isValidSplit(value['split'], amount)
  );
}

export function getSampleMembers(): Member[] {
  return sampleData.members.map((member) => ({ ...member }));
}

export function getSampleExpenses(): Expense[] {
  const rawExpenses: unknown[] = sampleData.expenses;
  return rawExpenses.filter(isValidExpense).map((expense) => ({
    ...expense,
    split:
      expense.split.type === 'equal'
        ? { type: 'equal', memberIds: [...expense.split.memberIds] }
        : expense.split.type === 'exact'
          ? { type: 'exact', shares: { ...expense.split.shares } }
          : { type: 'percent', shares: { ...expense.split.shares } },
  }));
}

/**
 * Loads expenses from localStorage.
 * - Returns sample expenses when no saved data exists yet.
 * - Preserves an empty array `[]` when the user intentionally deleted all expenses.
 * - Safely falls back to sample expenses if stored JSON is corrupted or invalid.
 */
export function loadExpenses(): Expense[] {
  try {
    const raw = window.localStorage.getItem(EXPENSES_STORAGE_KEY);
    if (raw === null) {
      return getSampleExpenses();
    }

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return getSampleExpenses();
    }

    if (!parsed.every(isValidExpense)) {
      return getSampleExpenses();
    }

    return parsed;
  } catch {
    return getSampleExpenses();
  }
}

/**
 * Saves the expenses array to localStorage safely.
 */
export function saveExpenses(expenses: readonly Expense[]): void {
  try {
    window.localStorage.setItem(EXPENSES_STORAGE_KEY, JSON.stringify(expenses));
  } catch {
    // Ignore storage quota or restricted context errors gracefully
  }
}
