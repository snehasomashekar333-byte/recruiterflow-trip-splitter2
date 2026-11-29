import { describe, expect, it } from 'vitest';
import { createAppStore } from '../app/store';
import {
  addExpense,
  createInitialExpensesState,
  deleteExpense,
} from '../features/expenses/expenseSlice';
import type { Expense } from '../types/expense';
import {
  EXPENSES_STORAGE_KEY,
  getSampleExpenses,
  loadExpenses,
  saveExpenses,
} from '../utils/storage';

describe('localStorage persistence and fallback behavior', () => {
  it('initializes from sample data when localStorage has no saved expenses', () => {
    const loaded = loadExpenses();
    expect(loaded).toHaveLength(6);
    expect(loaded).toEqual(getSampleExpenses());
  });

  it('falls back safely to sample data when localStorage has invalid JSON', () => {
    window.localStorage.setItem(EXPENSES_STORAGE_KEY, '{corrupted-json');
    const loaded = loadExpenses();
    expect(loaded).toEqual(getSampleExpenses());
  });

  it('falls back safely to sample data when localStorage contains malformed expense objects or inconsistent splits', () => {
    window.localStorage.setItem(
      EXPENSES_STORAGE_KEY,
      JSON.stringify([{ id: 'bad', amount: -5 }]),
    );
    expect(loadExpenses()).toEqual(getSampleExpenses());

    window.localStorage.setItem(
      EXPENSES_STORAGE_KEY,
      JSON.stringify([
        {
          id: 'bad-split',
          description: 'Mismatch',
          amount: 10000,
          paidBy: 'm1',
          date: '2026-03-14',
          category: 'Food',
          split: {
            type: 'exact',
            shares: { m1: 5000 },
          },
        },
      ]),
    );
    expect(loadExpenses()).toEqual(getSampleExpenses());
  });

  it('preserves an empty array when the user deletes all expenses', () => {
    saveExpenses([]);
    const loaded = loadExpenses();
    expect(loaded).toEqual([]);
  });

  it('persists added and deleted expenses via the Redux store', () => {
    const store = createAppStore(createInitialExpensesState());

    const newExpense: Expense = {
      id: 'e-custom-1',
      description: 'Kayaking',
      amount: 250000,
      paidBy: 'm2',
      date: '2026-03-16',
      category: 'Activities',
      split: {
        type: 'equal',
        memberIds: ['m1', 'm2'],
      },
    };

    store.dispatch(addExpense(newExpense));
    expect(store.getState().expenses.expenses).toHaveLength(7);
    expect(loadExpenses()).toHaveLength(7);

    for (const expense of [...store.getState().expenses.expenses]) {
      store.dispatch(deleteExpense(expense.id));
    }

    expect(store.getState().expenses.expenses).toEqual([]);
    expect(window.localStorage.getItem(EXPENSES_STORAGE_KEY)).toBe('[]');
    expect(loadExpenses()).toEqual([]);
  });
});
