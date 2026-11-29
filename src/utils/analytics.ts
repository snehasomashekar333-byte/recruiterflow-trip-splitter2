import {
  EXPENSE_CATEGORIES,
  type Expense,
  type ExpenseCategory,
  type Member,
} from '../types/expense';
import { calculateBalances } from './calculateBalances';
import { calculateExpenseShares } from './splitExpense';

export interface FinancialOverview {
  totalPaise: number;
  transactionCount: number;
  highestExpense: Expense | null;
  averagePaise: number;
}

export interface CategoryBreakdownItem {
  category: ExpenseCategory;
  totalPaise: number;
  count: number;
  percentage: number;
}

export interface MemberExpenseInvolvement {
  expense: Expense;
  paidPaise: number;
  sharePaise: number;
}

export interface MemberDetailStats {
  memberId: string;
  name: string;
  totalPaid: number;
  totalOwed: number;
  balance: number;
  participatedCount: number;
  paidCount: number;
  categories: ExpenseCategory[];
  expenseHistory: MemberExpenseInvolvement[];
}

export function computeFinancialOverview(
  expenses: readonly Expense[],
): FinancialOverview {
  const transactionCount = expenses.length;
  if (transactionCount === 0) {
    return {
      totalPaise: 0,
      transactionCount: 0,
      highestExpense: null,
      averagePaise: 0,
    };
  }

  let totalPaise = 0;
  let highestExpense: Expense | null = null;

  for (const expense of expenses) {
    totalPaise += expense.amount;
    if (!highestExpense || expense.amount > highestExpense.amount) {
      highestExpense = expense;
    }
  }

  const averagePaise = Math.round(totalPaise / transactionCount);

  return {
    totalPaise,
    transactionCount,
    highestExpense,
    averagePaise,
  };
}

export function computeCategoryBreakdown(
  expenses: readonly Expense[],
): CategoryBreakdownItem[] {
  const totalsByCategory: Record<ExpenseCategory, { total: number; count: number }> = {
    Food: { total: 0, count: 0 },
    Travel: { total: 0, count: 0 },
    Stay: { total: 0, count: 0 },
    Activities: { total: 0, count: 0 },
    Other: { total: 0, count: 0 },
  };

  let grandTotal = 0;
  for (const expense of expenses) {
    grandTotal += expense.amount;
    const bucket = totalsByCategory[expense.category];
    bucket.total += expense.amount;
    bucket.count += 1;
  }

  return EXPENSE_CATEGORIES.map((category) => {
    const bucket = totalsByCategory[category];
    const percentage =
      grandTotal > 0
        ? Math.round((bucket.total / grandTotal) * 1000) / 10
        : 0;
    return {
      category,
      totalPaise: bucket.total,
      count: bucket.count,
      percentage,
    };
  });
}

export function computeHighestExpenses(
  expenses: readonly Expense[],
  limit = 5,
): Expense[] {
  return [...expenses]
    .sort((a, b) => {
      if (b.amount !== a.amount) {
        return b.amount - a.amount;
      }
      return b.date.localeCompare(a.date);
    })
    .slice(0, limit);
}

export function computeMemberStats(
  members: readonly Member[],
  expenses: readonly Expense[],
): MemberDetailStats[] {
  const balances = calculateBalances(members, expenses);
  const balanceByMemberId = new Map(balances.map((b) => [b.memberId, b]));

  const historyByMember = new Map<string, MemberExpenseInvolvement[]>();
  const categoriesByMember = new Map<string, Set<ExpenseCategory>>();
  const paidCountByMember = new Map<string, number>();

  for (const member of members) {
    historyByMember.set(member.id, []);
    categoriesByMember.set(member.id, new Set());
    paidCountByMember.set(member.id, 0);
  }

  const orderedExpenses = [...expenses].sort((a, b) =>
    b.date.localeCompare(a.date),
  );

  for (const expense of orderedExpenses) {
    const shares = calculateExpenseShares(expense);
    if (paidCountByMember.has(expense.paidBy)) {
      paidCountByMember.set(
        expense.paidBy,
        (paidCountByMember.get(expense.paidBy) ?? 0) + 1,
      );
    }

    for (const member of members) {
      const paidPaise = expense.paidBy === member.id ? expense.amount : 0;
      const sharePaise = shares[member.id] ?? 0;

      if (paidPaise > 0 || sharePaise > 0) {
        historyByMember.get(member.id)?.push({
          expense,
          paidPaise,
          sharePaise,
        });
        categoriesByMember.get(member.id)?.add(expense.category);
      }
    }
  }

  return members.map((member) => {
    const bal = balanceByMemberId.get(member.id);
    const history = historyByMember.get(member.id) ?? [];
    const categorySet = categoriesByMember.get(member.id) ?? new Set();
    const participatedCount = history.filter((item) => item.sharePaise > 0).length;

    return {
      memberId: member.id,
      name: member.name,
      totalPaid: bal?.totalPaid ?? 0,
      totalOwed: bal?.totalOwed ?? 0,
      balance: bal?.balance ?? 0,
      participatedCount,
      paidCount: paidCountByMember.get(member.id) ?? 0,
      categories: EXPENSE_CATEGORIES.filter((cat) => categorySet.has(cat)),
      expenseHistory: history,
    };
  });
}
