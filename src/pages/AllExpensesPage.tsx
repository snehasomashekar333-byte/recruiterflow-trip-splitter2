import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../app/hooks';
import { ExpensesWorkspace } from '../components/ExpensesWorkspace';
import { deleteExpense } from '../features/expenses/expenseSlice';

export function AllExpensesPage() {
  const dispatch = useAppDispatch();
  const members = useAppSelector((state) => state.expenses.members);
  const expenses = useAppSelector((state) => state.expenses.expenses);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!toastMessage) {
      return;
    }
    const timerId = window.setTimeout(() => {
      setToastMessage(null);
    }, 4000);
    return () => {
      window.clearTimeout(timerId);
    };
  }, [toastMessage]);

  return (
    <div className="page-stack">
      {toastMessage ? (
        <div className="toast-banner" role="status" aria-live="polite">
          <span>{toastMessage}</span>
          <button
            type="button"
            className="toast-close"
            aria-label="Dismiss notification"
            onClick={() => {
              setToastMessage(null);
            }}
          >
            ×
          </button>
        </div>
      ) : null}

      <section className="page-header">
        <div>
          <h1 className="page-title">Expenses Ledger</h1>
          <p className="page-subtitle">
            Search, filter, sort, inspect, or export all Goa Trip expenses.
          </p>
        </div>
        <Link to="/expenses/new" className="btn btn-primary">
          <Plus size={16} aria-hidden="true" />
          <span>Add Expense</span>
        </Link>
      </section>

      <ExpensesWorkspace
        expenses={expenses}
        members={members}
        title="All Transactions"
        onDeleteExpense={(expenseId) => {
          dispatch(deleteExpense(expenseId));
        }}
        onNotify={(message) => {
          setToastMessage(message);
        }}
      />
    </div>
  );
}
