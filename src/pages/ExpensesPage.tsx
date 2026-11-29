import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowUpRight,
  IndianRupee,
  MapPin,
  Plus,
  Receipt,
  TrendingUp,
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../app/hooks';
import { BalanceCard } from '../components/BalanceCard';
import { CategoryIcon } from '../components/CategoryIcon';
import { ExpensesWorkspace } from '../components/ExpensesWorkspace';
import { SettlementPanel } from '../components/SettlementPanel';
import { deleteExpense } from '../features/expenses/expenseSlice';
import {
  computeCategoryBreakdown,
  computeFinancialOverview,
} from '../utils/analytics';
import { calculateBalances } from '../utils/calculateBalances';
import { formatPaise } from '../utils/formatCurrency';
import { getTimeGreeting } from '../utils/formatDisplay';
import { calculateSettlements } from '../utils/settlements';

function readToastFromLocationState(state: unknown): string | null {
  if (typeof state !== 'object' || state === null) {
    return null;
  }
  const descriptor = Object.getOwnPropertyDescriptor(state, 'toast');
  return descriptor && typeof descriptor.value === 'string'
    ? descriptor.value
    : null;
}

export function ExpensesPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();

  const members = useAppSelector((state) => state.expenses.members);
  const expenses = useAppSelector((state) => state.expenses.expenses);

  const [toastMessage, setToastMessage] = useState<string | null>(() =>
    readToastFromLocationState(location.state),
  );

  useEffect(() => {
    const incomingToast = readToastFromLocationState(location.state);
    if (incomingToast) {
      setToastMessage(incomingToast);
      void navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.pathname, location.state, navigate]);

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

  const memberBalances = useMemo(
    () => calculateBalances(members, expenses),
    [members, expenses],
  );

  const overview = useMemo(
    () => computeFinancialOverview(expenses),
    [expenses],
  );

  const settlementSuggestions = useMemo(
    () => calculateSettlements(memberBalances),
    [memberBalances],
  );

  const categoryBreakdown = useMemo(
    () =>
      computeCategoryBreakdown(expenses).filter((item) => item.totalPaise > 0),
    [expenses],
  );

  const greeting = getTimeGreeting();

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

      {/* Dashboard Header */}
      <section className="page-header">
        <div>
          <div className="header-meta-row">
            <span className="greeting-text">{greeting}</span>
            <span className="trip-chip">
              <MapPin size={12} aria-hidden="true" />
              <span>Goa Trip</span>
            </span>
          </div>
          <h1 className="page-title">Trip Splitter</h1>
          <p className="page-subtitle">
            Manage your trip expenses effortlessly.
          </p>
        </div>
        <Link to="/expenses/new" className="btn btn-primary">
          <Plus size={16} aria-hidden="true" />
          <span>Add Expense</span>
        </Link>
      </section>

      {/* Financial Overview Cards */}
      <section className="summary-grid-4" aria-label="Expense summary">
        <div className="summary-card">
          <div className="summary-card-head">
            <span className="summary-label">Total expenses</span>
            <span className="summary-icon" aria-hidden="true">
              <IndianRupee size={15} />
            </span>
          </div>
          <strong className="summary-value">
            {formatPaise(overview.totalPaise)}
          </strong>
          <span className="summary-hint">{members.length} trip members</span>
        </div>

        <div className="summary-card">
          <div className="summary-card-head">
            <span className="summary-label">Total transactions</span>
            <span className="summary-icon" aria-hidden="true">
              <Receipt size={15} />
            </span>
          </div>
          <strong className="summary-value">{overview.transactionCount}</strong>
          <span className="summary-hint">Recorded shared expenses</span>
        </div>

        <div className="summary-card">
          <div className="summary-card-head">
            <span className="summary-label">Highest expense</span>
            <span className="summary-icon" aria-hidden="true">
              <ArrowUpRight size={15} />
            </span>
          </div>
          <strong className="summary-value">
            {overview.highestExpense
              ? formatPaise(overview.highestExpense.amount)
              : formatPaise(0)}
          </strong>
          <span className="summary-hint">
            {overview.highestExpense
              ? `${overview.highestExpense.category} · single largest item`
              : 'No expenses recorded'}
          </span>
        </div>

        <div className="summary-card">
          <div className="summary-card-head">
            <span className="summary-label">Average expense</span>
            <span className="summary-icon" aria-hidden="true">
              <TrendingUp size={15} />
            </span>
          </div>
          <strong className="summary-value">
            {formatPaise(overview.averagePaise)}
          </strong>
          <span className="summary-hint">Per recorded transaction</span>
        </div>
      </section>

      {/* Members' Balances */}
      <section className="section-block" aria-labelledby="balances-heading">
        <div className="section-header">
          <h2 id="balances-heading" className="section-title">
            Members&apos; Balances
          </h2>
          <Link to="/members" className="section-action-link">
            View member details
          </Link>
        </div>
        <div className="balance-grid">
          {memberBalances.map((memberBalance) => (
            <BalanceCard
              key={memberBalance.memberId}
              memberBalance={memberBalance}
              totalTripExpensesPaise={overview.totalPaise}
            />
          ))}
        </div>
      </section>

      {/* Settlement Suggestions & Category Snapshot */}
      <section
        className="dashboard-split-grid"
        aria-label="Settlements and category snapshot"
      >
        <SettlementPanel
          suggestions={settlementSuggestions}
          hasExpenses={expenses.length > 0}
        />

        <div className="card recent-card">
          <div className="card-header-row">
            <div>
              <h2 className="section-title">Spending by Category</h2>
              <p className="card-subtitle">Quick breakdown across trip areas</p>
            </div>
            <Link to="/analytics" className="section-action-link">
              View Analytics
            </Link>
          </div>

          {categoryBreakdown.length === 0 ? (
            <div className="settlement-empty">
              <span>No category spending recorded yet.</span>
            </div>
          ) : (
            <ul className="recent-list">
              {categoryBreakdown
                .slice()
                .sort((a, b) => b.totalPaise - a.totalPaise)
                .map((item) => (
                  <li key={item.category} className="recent-item">
                    <div className="recent-left">
                      <span
                        className={`recent-cat-icon category-${item.category.toLowerCase()}`}
                      >
                        <CategoryIcon category={item.category} size={15} />
                      </span>
                      <div className="recent-info">
                        <span className="recent-desc">{item.category}</span>
                        <span className="recent-meta">
                          {item.count} {item.count === 1 ? 'expense' : 'expenses'} ·{' '}
                          {item.percentage}% of total
                        </span>
                      </div>
                    </div>
                    <strong className="recent-amount">
                      {formatPaise(item.totalPaise)}
                    </strong>
                  </li>
                ))}
            </ul>
          )}
        </div>
      </section>

      {/* Recent & Interactive Expense Table */}
      <section className="section-block" aria-labelledby="expenses-heading">
        <ExpensesWorkspace
          expenses={expenses}
          members={members}
          title="Recent Expenses"
          headerAction={
            <Link to="/expenses" className="section-action-link">
              View All Expenses
            </Link>
          }
          onDeleteExpense={(expenseId) => {
            dispatch(deleteExpense(expenseId));
          }}
          onNotify={(message) => {
            setToastMessage(message);
          }}
        />
      </section>
    </div>
  );
}
