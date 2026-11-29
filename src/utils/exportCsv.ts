import type { Expense, ExpenseSplit, Member } from '../types/expense';
import { calculateExpenseShares } from './splitExpense';

function paiseToFixedRupees(paise: number): string {
  const safe = Math.trunc(paise);
  const abs = Math.abs(safe);
  const rupees = Math.trunc(abs / 100);
  const rem = abs % 100;
  const sign = safe < 0 ? '-' : '';
  return `${sign}${String(rupees)}.${String(rem).padStart(2, '0')}`;
}

export function escapeCsvField(raw: string): string {
  const safeValue = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (/[",\n\r]/.test(safeValue)) {
    return `"${safeValue.replaceAll('"', '""')}"`;
  }
  return safeValue;
}

function getSplitTypeLabel(split: ExpenseSplit): string {
  switch (split.type) {
    case 'equal':
      return 'Equal';
    case 'exact':
      return 'Exact';
    case 'percent':
      return 'Percentage';
  }
}

export function formatExpensesCsv(
  expenses: readonly Expense[],
  members: readonly Member[],
): string {
  const memberNameById = new Map(members.map((m) => [m.id, m.name]));
  const header = [
    'Date',
    'Description',
    'Category',
    'Paid By',
    'Amount (INR)',
    'Split Type',
    'Participating Members',
  ].join(',');

  const rows = expenses.map((expense) => {
    const payerName = memberNameById.get(expense.paidBy) ?? 'Unknown';
    const shares = calculateExpenseShares(expense);
    const participantNames = Object.entries(shares)
      .filter(([, amount]) => amount > 0)
      .map(([memberId]) => memberNameById.get(memberId) ?? memberId)
      .join(', ');

    return [
      escapeCsvField(expense.date),
      escapeCsvField(expense.description),
      escapeCsvField(expense.category),
      escapeCsvField(payerName),
      escapeCsvField(paiseToFixedRupees(expense.amount)),
      escapeCsvField(getSplitTypeLabel(expense.split)),
      escapeCsvField(participantNames),
    ].join(',');
  });

  return [header, ...rows].join('\n');
}

export function downloadExpensesCsv(
  expenses: readonly Expense[],
  members: readonly Member[],
  filename = 'trip-splitter-expenses.csv',
): void {
  if (typeof URL.createObjectURL !== 'function') {
    return;
  }
  const csvContent = formatExpensesCsv(expenses, members);
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
