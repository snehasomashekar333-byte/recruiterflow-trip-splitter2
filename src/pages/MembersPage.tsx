import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../app/hooks';
import { CategoryIcon } from '../components/CategoryIcon';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { ExpenseDetailModal } from '../components/ExpenseDetailModal';
import { deleteExpense } from '../features/expenses/expenseSlice';
import type { Expense } from '../types/expense';
import { computeMemberStats } from '../utils/analytics';
import { formatPaise } from '../utils/formatCurrency';
import {
  formatDisplayDate,
  formatSplitLabel,
  getAvatarTone,
} from '../utils/formatDisplay';

export function MembersPage() {
  const dispatch = useAppDispatch();
  const [searchParams, setSearchParams] = useSearchParams();
  const members = useAppSelector((state) => state.expenses.members);
  const expenses = useAppSelector((state) => state.expenses.expenses);

  const memberStats = useMemo(
    () => computeMemberStats(members, expenses),
    [members, expenses],
  );

  const requestedMemberId = searchParams.get('member');
  const [selectedMemberId, setSelectedMemberId] = useState<string>(() => {
    const exists = members.some((m) => m.id === requestedMemberId);
    return exists && requestedMemberId ? requestedMemberId : (members[0]?.id ?? '');
  });

  useEffect(() => {
    if (
      requestedMemberId &&
      members.some((m) => m.id === requestedMemberId) &&
      requestedMemberId !== selectedMemberId
    ) {
      setSelectedMemberId(requestedMemberId);
    }
  }, [requestedMemberId, members, selectedMemberId]);

  const [detailExpense, setDetailExpense] = useState<Expense | null>(null);
  const [expenseToDelete, setExpenseToDelete] = useState<Expense | null>(null);

  const activeMember =
    memberStats.find((m) => m.memberId === selectedMemberId) ?? memberStats[0];

  const handleSelectMember = (memberId: string) => {
    setSelectedMemberId(memberId);
    setSearchParams({ member: memberId }, { replace: true });
  };

  return (
    <div className="page-stack">
      <section className="page-header">
        <div>
          <h1 className="page-title">Trip Members</h1>
          <p className="page-subtitle">
            Inspect individual contributions, shares, categories, and expense history.
          </p>
        </div>
      </section>

      <section className="members-selector-grid" aria-label="Select member">
        {memberStats.map((stat) => {
          const isSelected = activeMember?.memberId === stat.memberId;
          const statusVariant =
            stat.balance > 0
              ? 'positive'
              : stat.balance < 0
                ? 'negative'
                : 'settled';
          const statusLabel =
            stat.balance > 0
              ? `Gets back ${formatPaise(stat.balance)}`
              : stat.balance < 0
                ? `Owes ${formatPaise(Math.abs(stat.balance))}`
                : 'Settled up';

          return (
            <button
              key={stat.memberId}
              type="button"
              className={`member-select-card ${
                isSelected ? 'member-select-card-active' : ''
              }`}
              aria-pressed={isSelected}
              onClick={() => {
                handleSelectMember(stat.memberId);
              }}
            >
              <div className="member-select-top">
                <span
                  className={`member-avatar ${getAvatarTone(stat.memberId)}`}
                  aria-hidden="true"
                >
                  {stat.name.charAt(0)}
                </span>
                <div className="member-select-name-wrap">
                  <strong className="member-select-name">{stat.name}</strong>
                  <span className="member-select-count">
                    {stat.participatedCount} participated · {stat.paidCount} paid
                  </span>
                </div>
              </div>
              <span className={`balance-status balance-status-${statusVariant}`}>
                {statusLabel}
              </span>
            </button>
          );
        })}
      </section>

      {activeMember ? (
        <section className="card member-detail-card" aria-label={`${activeMember.name} details`}>
          <div className="member-detail-header">
            <div className="member-detail-identity">
              <div
                className={`member-avatar member-avatar-lg ${getAvatarTone(
                  activeMember.memberId,
                )}`}
                aria-hidden="true"
              >
                {activeMember.name.charAt(0)}
              </div>
              <div>
                <h2 className="member-detail-name">{activeMember.name}</h2>
                <p className="card-subtitle">
                  Participated in {activeMember.participatedCount}{' '}
                  {activeMember.participatedCount === 1 ? 'expense' : 'expenses'}
                </p>
              </div>
            </div>

            <div className="member-detail-categories">
              {activeMember.categories.length === 0 ? (
                <span className="badge-pill">No categories yet</span>
              ) : (
                activeMember.categories.map((category) => (
                  <span
                    key={category}
                    className={`category-badge category-${category.toLowerCase()}`}
                  >
                    <CategoryIcon category={category} size={13} />
                    <span>{category}</span>
                  </span>
                ))
              )}
            </div>
          </div>

          <div className="member-metrics-grid">
            <div className="member-metric-box">
              <span className="summary-label">Total Paid</span>
              <strong className="member-metric-val">
                {formatPaise(activeMember.totalPaid)}
              </strong>
            </div>
            <div className="member-metric-box">
              <span className="summary-label">Total Share</span>
              <strong className="member-metric-val">
                {formatPaise(activeMember.totalOwed)}
              </strong>
            </div>
            <div className="member-metric-box">
              <span className="summary-label">Net Balance</span>
              <strong
                className={`member-metric-val ${
                  activeMember.balance > 0
                    ? 'text-positive'
                    : activeMember.balance < 0
                      ? 'text-negative'
                      : ''
                }`}
              >
                {activeMember.balance > 0
                  ? `+${formatPaise(activeMember.balance)}`
                  : activeMember.balance < 0
                    ? `-${formatPaise(Math.abs(activeMember.balance))}`
                    : formatPaise(0)}
              </strong>
            </div>
            <div className="member-metric-box">
              <span className="summary-label">Expenses Participated</span>
              <strong className="member-metric-val">
                {activeMember.participatedCount}
              </strong>
            </div>
          </div>

          <div className="member-history-section">
            <h3 className="section-title">Expense History</h3>
            {activeMember.expenseHistory.length === 0 ? (
              <p className="card-subtitle">
                {activeMember.name} has not participated in any recorded expenses yet.
              </p>
            ) : (
              <ul className="member-history-list">
                {activeMember.expenseHistory.map(
                  ({ expense, paidPaise, sharePaise }) => (
                    <li key={expense.id}>
                      <button
                        type="button"
                        className="member-history-row"
                        onClick={() => {
                          setDetailExpense(expense);
                        }}
                      >
                        <div className="recent-left">
                          <span
                            className={`recent-cat-icon category-${expense.category.toLowerCase()}`}
                          >
                            <CategoryIcon category={expense.category} size={15} />
                          </span>
                          <div className="recent-info">
                            <span className="recent-desc">
                              {expense.description}
                            </span>
                            <span className="recent-meta">
                              {formatDisplayDate(expense.date)} ·{' '}
                              {expense.category} ·{' '}
                              {formatSplitLabel(expense.split)}
                            </span>
                          </div>
                        </div>

                        <div className="member-history-amounts">
                          {paidPaise > 0 ? (
                            <span className="history-paid-chip">
                              Paid {formatPaise(paidPaise)}
                            </span>
                          ) : null}
                          <span className="history-share-text">
                            Share: <strong>{formatPaise(sharePaise)}</strong>
                          </span>
                        </div>
                      </button>
                    </li>
                  ),
                )}
              </ul>
            )}
          </div>
        </section>
      ) : null}

      <ExpenseDetailModal
        expense={detailExpense}
        members={members}
        onClose={() => {
          setDetailExpense(null);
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
        onConfirm={() => {
          if (expenseToDelete) {
            dispatch(deleteExpense(expenseToDelete.id));
            setExpenseToDelete(null);
          }
        }}
      />
    </div>
  );
}
