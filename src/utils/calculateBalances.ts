import type { Expense, Member, MemberBalance } from '../types/expense';
import { calculateExpenseShares } from './splitExpense';

/**
 * Calculates each member's total paid, total owed, and net balance in integer paise.
 * Net Balance = Total Amount Paid - Total Share Owed.
 * Positive means the member receives money; negative means they owe money.
 */
export function calculateBalances(
  members: readonly Member[],
  expenses: readonly Expense[],
): MemberBalance[] {
  const paidByMember: Record<string, number> = {};
  const owedByMember: Record<string, number> = {};

  for (const member of members) {
    paidByMember[member.id] = 0;
    owedByMember[member.id] = 0;
  }

  for (const expense of expenses) {
    if (Object.hasOwn(paidByMember, expense.paidBy)) {
      paidByMember[expense.paidBy] =
        (paidByMember[expense.paidBy] ?? 0) + Math.trunc(expense.amount);
    }

    const shares = calculateExpenseShares(expense);
    for (const [memberId, sharePaise] of Object.entries(shares)) {
      if (Object.hasOwn(owedByMember, memberId)) {
        owedByMember[memberId] =
          (owedByMember[memberId] ?? 0) + Math.trunc(sharePaise);
      }
    }
  }

  return members.map((member) => {
    const totalPaid = paidByMember[member.id] ?? 0;
    const totalOwed = owedByMember[member.id] ?? 0;
    return {
      memberId: member.id,
      name: member.name,
      totalPaid,
      totalOwed,
      balance: totalPaid - totalOwed,
    };
  });
}
