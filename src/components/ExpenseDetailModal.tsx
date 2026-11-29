import { useEffect, useRef } from 'react';
import { Calendar, User, Users, X } from 'lucide-react';
import type { Expense, Member } from '../types/expense';
import { formatPaise } from '../utils/formatCurrency';
import {
  formatDisplayDate,
  formatSplitLabel,
  getAvatarTone,
} from '../utils/formatDisplay';
import { calculateExpenseShares } from '../utils/splitExpense';
import { CategoryIcon } from './CategoryIcon';

interface ExpenseDetailModalProps {
  expense: Expense | null;
  members: readonly Member[];
  onClose: () => void;
  onRequestDelete: (expense: Expense) => void;
}

export function ExpenseDetailModal({
  expense,
  members,
  onClose,
  onRequestDelete,
}: ExpenseDetailModalProps) {
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!expense) {
      return;
    }

    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [expense, onClose]);

  if (!expense) {
    return null;
  }

  const memberNameById = new Map(members.map((m) => [m.id, m.name]));
  const payerName = memberNameById.get(expense.paidBy) ?? 'Unknown';
  const shares = calculateExpenseShares(expense);

  const participatingMembers = members
    .filter((member) => Object.hasOwn(shares, member.id))
    .map((member) => {
      const sharePaise = shares[member.id] ?? 0;
      const explicitPercent =
        expense.split.type === 'percent'
          ? (expense.split.shares[member.id] ?? 0)
          : expense.amount > 0
            ? Math.round((sharePaise / expense.amount) * 1000) / 10
            : 0;
      return {
        member,
        sharePaise,
        percent: explicitPercent,
      };
    });

  return (
    <div
      className="dialog-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        className="dialog-panel detail-modal-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="expense-detail-title"
      >
        <div className="detail-modal-header">
          <div>
            <span
              className={`category-badge category-${expense.category.toLowerCase()}`}
            >
              <CategoryIcon category={expense.category} size={13} />
              <span>{expense.category}</span>
            </span>
            <h2 id="expense-detail-title" className="detail-modal-title">
              {expense.description}
            </h2>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            className="btn-icon-subtle"
            aria-label="Close expense details"
            onClick={onClose}
          >
            <X size={18} />
          </button>
        </div>

        <div className="detail-amount-banner">
          <span className="detail-amount-label">Total Expense</span>
          <strong className="detail-amount-value">
            {formatPaise(expense.amount)}
          </strong>
        </div>

        <div className="detail-meta-grid">
          <div className="detail-meta-item">
            <span className="detail-meta-label">
              <User size={13} aria-hidden="true" />
              Paid by
            </span>
            <span className="detail-meta-value">{payerName}</span>
          </div>
          <div className="detail-meta-item">
            <span className="detail-meta-label">
              <Calendar size={13} aria-hidden="true" />
              Date
            </span>
            <span className="detail-meta-value">
              {formatDisplayDate(expense.date)}
            </span>
          </div>
          <div className="detail-meta-item detail-meta-full">
            <span className="detail-meta-label">
              <Users size={13} aria-hidden="true" />
              Split Method
            </span>
            <span className="detail-meta-value">
              {formatSplitLabel(expense.split)}
            </span>
          </div>
        </div>

        <div className="detail-shares-section">
          <h3 className="detail-shares-heading">Member Breakdown</h3>
          <ul className="detail-shares-list">
            {participatingMembers.map(({ member, sharePaise, percent }) => (
              <li key={member.id} className="detail-share-row">
                <span className="detail-share-member">
                  <span
                    className={`mini-avatar ${getAvatarTone(member.id)}`}
                    aria-hidden="true"
                  >
                    {member.name.charAt(0)}
                  </span>
                  <span>{member.name}</span>
                  {member.id === expense.paidBy ? (
                    <span className="payer-tag">Payer</span>
                  ) : null}
                </span>
                <span className="detail-share-numbers">
                  <span className="detail-share-percent">
                    {expense.split.type === 'percent'
                      ? `${String(percent)}%`
                      : `${String(percent)}% of total`}
                  </span>
                  <strong className="detail-share-amount">
                    {formatPaise(sharePaise)}
                  </strong>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="dialog-actions detail-modal-actions">
          <button
            type="button"
            className="btn btn-danger-outline"
            onClick={() => {
              onClose();
              onRequestDelete(expense);
            }}
          >
            Delete Expense
          </button>
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
