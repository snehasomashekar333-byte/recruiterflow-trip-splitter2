import { Trash2 } from 'lucide-react';
import type { Expense, Member } from '../types/expense';
import { formatPaise } from '../utils/formatCurrency';
import { formatDisplayDate, formatSplitLabel } from '../utils/formatDisplay';
import { CategoryIcon } from './CategoryIcon';

interface ExpenseTableProps {
  expenses: readonly Expense[];
  members: readonly Member[];
  onSelectExpense: (expense: Expense) => void;
  onRequestDelete: (expense: Expense) => void;
}

export function ExpenseTable({
  expenses,
  members,
  onSelectExpense,
  onRequestDelete,
}: ExpenseTableProps) {
  const memberNameById = new Map<string, string>(
    members.map((member) => [member.id, member.name]),
  );

  return (
    <div className="table-scroll">
      <table className="expense-table">
        <thead>
          <tr>
            <th scope="col">Date</th>
            <th scope="col">Description</th>
            <th scope="col">Category</th>
            <th scope="col">Paid by</th>
            <th scope="col" className="text-right">
              Amount
            </th>
            <th scope="col">Split</th>
            <th scope="col" className="text-right">
              Actions
            </th>
          </tr>
        </thead>
        <tbody>
          {expenses.map((expense) => {
            const payerName = memberNameById.get(expense.paidBy) ?? 'Unknown';
            const categorySlug = expense.category.toLowerCase();

            return (
              <tr
                key={expense.id}
                className="expense-row-interactive"
                tabIndex={0}
                aria-label={`View details for ${expense.description}`}
                onClick={() => {
                  onSelectExpense(expense);
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    onSelectExpense(expense);
                  }
                }}
              >
                <td className="cell-date">{formatDisplayDate(expense.date)}</td>
                <td className="cell-description">
                  <span className="cell-desc-inner">{expense.description}</span>
                </td>
                <td>
                  <span className={`category-badge category-${categorySlug}`}>
                    <CategoryIcon category={expense.category} size={13} />
                    <span>{expense.category}</span>
                  </span>
                </td>
                <td>{payerName}</td>
                <td className="text-right cell-amount">
                  {formatPaise(expense.amount)}
                </td>
                <td className="cell-split">{formatSplitLabel(expense.split)}</td>
                <td className="text-right">
                  <button
                    type="button"
                    className="btn-icon-danger"
                    aria-label={`Delete ${expense.description}`}
                    onClick={(event) => {
                      event.stopPropagation();
                      onRequestDelete(expense);
                    }}
                    onKeyDown={(event) => {
                      event.stopPropagation();
                    }}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                    <span>Delete</span>
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
