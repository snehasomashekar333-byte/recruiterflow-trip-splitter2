import type { Expense, ExpenseCategory, Member } from '../types/expense';
import { calculateExpenseShares } from './splitExpense';

export type ExpenseSortOption = 'newest' | 'oldest' | 'highest' | 'lowest';

export interface ExpenseFilters {
  searchQuery: string;
  category: 'All' | ExpenseCategory;
  paidBy: string;
  dateFrom: string;
  dateTo: string;
  sortBy: ExpenseSortOption;
}

export const DEFAULT_EXPENSE_FILTERS: ExpenseFilters = {
  searchQuery: '',
  category: 'All',
  paidBy: 'All',
  dateFrom: '',
  dateTo: '',
  sortBy: 'newest',
};

export function filterAndSortExpenses(
  expenses: readonly Expense[],
  members: readonly Member[],
  filters: ExpenseFilters,
): Expense[] {
  const memberNameById = new Map(members.map((m) => [m.id, m.name]));
  const query = filters.searchQuery.trim().toLowerCase();

  const indexed = expenses
    .map((expense, index) => ({ expense, index }))
    .filter(({ expense }) => {
      if (filters.category !== 'All' && expense.category !== filters.category) {
        return false;
      }

      if (filters.paidBy !== 'All' && expense.paidBy !== filters.paidBy) {
        return false;
      }

      if (filters.dateFrom && expense.date < filters.dateFrom) {
        return false;
      }

      if (filters.dateTo && expense.date > filters.dateTo) {
        return false;
      }

      if (query.length > 0) {
        const descMatch = expense.description.toLowerCase().includes(query);
        const categoryMatch = expense.category.toLowerCase().includes(query);
        const payerName = (memberNameById.get(expense.paidBy) ?? '').toLowerCase();
        const payerMatch = payerName.includes(query);

        const shares = calculateExpenseShares(expense);
        const participantMatch = Object.keys(shares).some((memberId) =>
          (memberNameById.get(memberId) ?? '').toLowerCase().includes(query),
        );

        if (!descMatch && !categoryMatch && !payerMatch && !participantMatch) {
          return false;
        }
      }

      return true;
    });

  indexed.sort((a, b) => {
    switch (filters.sortBy) {
      case 'newest': {
        const dateOrder = b.expense.date.localeCompare(a.expense.date);
        return dateOrder !== 0 ? dateOrder : b.index - a.index;
      }
      case 'oldest': {
        const dateOrder = a.expense.date.localeCompare(b.expense.date);
        return dateOrder !== 0 ? dateOrder : a.index - b.index;
      }
      case 'highest': {
        if (b.expense.amount !== a.expense.amount) {
          return b.expense.amount - a.expense.amount;
        }
        return b.expense.date.localeCompare(a.expense.date);
      }
      case 'lowest': {
        if (a.expense.amount !== b.expense.amount) {
          return a.expense.amount - b.expense.amount;
        }
        return b.expense.date.localeCompare(a.expense.date);
      }
    }
  });

  return indexed.map((item) => item.expense);
}
