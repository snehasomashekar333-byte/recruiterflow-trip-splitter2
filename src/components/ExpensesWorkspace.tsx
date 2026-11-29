import { useMemo, useState, type ReactNode } from 'react';
import { Download, RotateCcw, Search } from 'lucide-react';
import {
  EXPENSE_CATEGORIES,
  type Expense,
  type Member,
} from '../types/expense';
import { downloadExpensesCsv } from '../utils/exportCsv';
import {
  DEFAULT_EXPENSE_FILTERS,
  filterAndSortExpenses,
  type ExpenseFilters,
  type ExpenseSortOption,
} from '../utils/filterExpenses';
import { formatPaise } from '../utils/formatCurrency';
import { ConfirmDialog } from './ConfirmDialog';
import { EmptyState } from './EmptyState';
import { ExpenseDetailModal } from './ExpenseDetailModal';
import { ExpenseTable } from './ExpenseTable';

interface ExpensesWorkspaceProps {
  expenses: readonly Expense[];
  members: readonly Member[];
  title?: string;
  headerAction?: ReactNode;
  onDeleteExpense: (expenseId: string) => void;
  onNotify: (message: string) => void;
}

const SORT_OPTIONS: readonly { value: ExpenseSortOption; label: string }[] = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'highest', label: 'Highest amount' },
  { value: 'lowest', label: 'Lowest amount' },
];

export function ExpensesWorkspace({
  expenses,
  members,
  title = 'Expenses',
  headerAction,
  onDeleteExpense,
  onNotify,
}: ExpensesWorkspaceProps) {
  const [filters, setFilters] = useState<ExpenseFilters>(DEFAULT_EXPENSE_FILTERS);
  const [selectedExpense, setSelectedExpense] = useState<Expense | null>(null);
  const [expenseToDelete, setExpenseToDelete] = useState<Expense | null>(null);

  const filteredExpenses = useMemo(
    () => filterAndSortExpenses(expenses, members, filters),
    [expenses, members, filters],
  );

  const filteredTotalPaise = useMemo(
    () => filteredExpenses.reduce((sum, expense) => sum + expense.amount, 0),
    [filteredExpenses],
  );

  const hasActiveFilters =
    filters.searchQuery.trim().length > 0 ||
    filters.category !== 'All' ||
    filters.paidBy !== 'All' ||
    filters.dateFrom.length > 0 ||
    filters.dateTo.length > 0 ||
    filters.sortBy !== 'newest';

  const handleClearFilters = () => {
    setFilters(DEFAULT_EXPENSE_FILTERS);
  };

  const handleExportCsv = () => {
    if (filteredExpenses.length === 0) {
      return;
    }
    downloadExpensesCsv(filteredExpenses, members);
    onNotify(
      `Exported ${String(filteredExpenses.length)} ${
        filteredExpenses.length === 1 ? 'expense' : 'expenses'
      } to CSV`,
    );
  };

  const handleConfirmDelete = () => {
    if (!expenseToDelete) {
      return;
    }
    onDeleteExpense(expenseToDelete.id);
    setExpenseToDelete(null);
    onNotify('Expense deleted successfully');
  };

  const isOnlyCategoryFilterActive =
    filters.category !== 'All' &&
    filters.searchQuery.trim().length === 0 &&
    filters.paidBy === 'All' &&
    filters.dateFrom.length === 0 &&
    filters.dateTo.length === 0;

  return (
    <>
      <div className="card">
        <div className="table-toolbar table-toolbar-upgraded">
          <div>
            <h2 id="expenses-heading" className="section-title">
              {title}
            </h2>
            {expenses.length > 0 ? (
              <p className="filtered-summary">
                Showing {filteredExpenses.length}{' '}
                {filteredExpenses.length === 1 ? 'expense' : 'expenses'} · Total:{' '}
                <strong>{formatPaise(filteredTotalPaise)}</strong>
              </p>
            ) : null}
          </div>

          {expenses.length > 0 ? (
            <div className="toolbar-actions">
              {headerAction}
              {hasActiveFilters ? (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={handleClearFilters}
                >
                  <RotateCcw size={14} aria-hidden="true" />
                  <span>Clear filters</span>
                </button>
              ) : null}
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={filteredExpenses.length === 0}
                onClick={handleExportCsv}
              >
                <Download size={14} aria-hidden="true" />
                <span>Export CSV</span>
              </button>
            </div>
          ) : null}
        </div>

        {expenses.length > 0 ? (
          <div className="filter-bar" aria-label="Search and filter expenses">
            <div className="search-input-wrap">
              <Search size={15} className="search-icon" aria-hidden="true" />
              <input
                type="search"
                aria-label="Search expenses"
                className="form-input form-input-search"
                placeholder="Search description, member, or category..."
                value={filters.searchQuery}
                onChange={(event) => {
                  const searchQuery = event.target.value;
                  setFilters((prev) => ({ ...prev, searchQuery }));
                }}
              />
            </div>

            <div className="filter-controls-grid">
              <div className="filter-control-item">
                <label htmlFor="category-filter" className="filter-label">
                  Category
                </label>
                <select
                  id="category-filter"
                  className="form-select form-select-compact"
                  value={filters.category}
                  onChange={(event) => {
                    const value = event.target.value;
                    if (value === 'All') {
                      setFilters((prev) => ({ ...prev, category: 'All' }));
                    } else {
                      const matched = EXPENSE_CATEGORIES.find(
                        (cat) => cat === value,
                      );
                      if (matched) {
                        setFilters((prev) => ({ ...prev, category: matched }));
                      }
                    }
                  }}
                >
                  <option value="All">All Categories</option>
                  {EXPENSE_CATEGORIES.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </div>

              <div className="filter-control-item">
                <label htmlFor="payer-filter" className="filter-label">
                  Paid by
                </label>
                <select
                  id="payer-filter"
                  className="form-select form-select-compact"
                  value={filters.paidBy}
                  onChange={(event) => {
                    const paidBy = event.target.value;
                    setFilters((prev) => ({ ...prev, paidBy }));
                  }}
                >
                  <option value="All">All Members</option>
                  {members.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="filter-control-item">
                <label htmlFor="sort-expenses" className="filter-label">
                  Sort
                </label>
                <select
                  id="sort-expenses"
                  className="form-select form-select-compact"
                  value={filters.sortBy}
                  onChange={(event) => {
                    const matchedSort = SORT_OPTIONS.find(
                      (option) => option.value === event.target.value,
                    );
                    if (matchedSort) {
                      setFilters((prev) => ({
                        ...prev,
                        sortBy: matchedSort.value,
                      }));
                    }
                  }}
                >
                  {SORT_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="filter-control-item">
                <label htmlFor="date-from-filter" className="filter-label">
                  From
                </label>
                <input
                  id="date-from-filter"
                  type="date"
                  className="form-input form-input-date-compact"
                  value={filters.dateFrom}
                  onChange={(event) => {
                    const dateFrom = event.target.value;
                    setFilters((prev) => ({ ...prev, dateFrom }));
                  }}
                />
              </div>

              <div className="filter-control-item">
                <label htmlFor="date-to-filter" className="filter-label">
                  To
                </label>
                <input
                  id="date-to-filter"
                  type="date"
                  className="form-input form-input-date-compact"
                  value={filters.dateTo}
                  onChange={(event) => {
                    const dateTo = event.target.value;
                    setFilters((prev) => ({ ...prev, dateTo }));
                  }}
                />
              </div>
            </div>
          </div>
        ) : null}

        {expenses.length === 0 ? (
          <EmptyState
            title="No expenses yet"
            description="Start tracking your shared trip costs by adding your first expense."
            actionLabel="Add your first expense"
            actionTo="/expenses/new"
          />
        ) : filteredExpenses.length === 0 ? (
          <EmptyState
            title={
              isOnlyCategoryFilterActive
                ? `No ${filters.category} expenses`
                : 'No matching expenses'
            }
            description="No recorded expenses match your current search or filter criteria."
            actionLabel="Clear filter"
            onAction={handleClearFilters}
          />
        ) : (
          <ExpenseTable
            expenses={filteredExpenses}
            members={members}
            onSelectExpense={(expense) => {
              setSelectedExpense(expense);
            }}
            onRequestDelete={(expense) => {
              setExpenseToDelete(expense);
            }}
          />
        )}
      </div>

      <ExpenseDetailModal
        expense={selectedExpense}
        members={members}
        onClose={() => {
          setSelectedExpense(null);
        }}
        onRequestDelete={(expense) => {
          setExpenseToDelete(expense);
        }}
      />

      <ConfirmDialog
        isOpen={expenseToDelete !== null}
        title="Delete expense?"
        message={
          expenseToDelete
            ? `Are you sure you want to delete "${expenseToDelete.description}" (${formatPaise(expenseToDelete.amount)})? Member balances will be recalculated immediately.`
            : ''
        }
        confirmLabel="Delete"
        cancelLabel="Cancel"
        onCancel={() => {
          setExpenseToDelete(null);
        }}
        onConfirm={handleConfirmDelete}
      />
    </>
  );
}
