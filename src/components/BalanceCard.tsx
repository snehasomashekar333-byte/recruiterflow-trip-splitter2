import { Link } from 'react-router-dom';
import type { MemberBalance } from '../types/expense';
import { formatPaise } from '../utils/formatCurrency';
import { getAvatarTone } from '../utils/formatDisplay';

interface BalanceCardProps {
  memberBalance: MemberBalance;
  totalTripExpensesPaise?: number;
}

export function BalanceCard({
  memberBalance,
  totalTripExpensesPaise = 0,
}: BalanceCardProps) {
  const { memberId, name, balance, totalPaid, totalOwed } = memberBalance;
  const initial = name.trim().charAt(0).toUpperCase() || '?';

  const statusVariant =
    balance > 0 ? 'positive' : balance < 0 ? 'negative' : 'settled';

  const statusText =
    balance > 0
      ? `Gets back ${formatPaise(balance)}`
      : balance < 0
        ? `Owes ${formatPaise(Math.abs(balance))}`
        : 'Settled up';

  const contributionPct =
    totalTripExpensesPaise > 0
      ? Math.min(
          100,
          Math.round((totalPaid / totalTripExpensesPaise) * 100),
        )
      : 0;

  return (
    <article
      className={`balance-card balance-card-${statusVariant}`}
      aria-label={`${name}: ${statusText}`}
    >
      <div className="balance-card-top">
        <div
          className={`member-avatar ${getAvatarTone(memberId)}`}
          aria-hidden="true"
        >
          {initial}
        </div>
        <div className="balance-member-info">
          <div className="balance-name-row">
            <h3 className="balance-member-name">{name}</h3>
            <Link
              to={`/members?member=${memberId}`}
              className="balance-detail-link"
              aria-label={`View ${name}'s details`}
            >
              Details
            </Link>
          </div>
          <span className={`balance-status balance-status-${statusVariant}`}>
            {statusText}
          </span>
        </div>
      </div>

      <div className="balance-progress-wrap">
        <div className="balance-progress-label-row">
          <span>Paid contribution</span>
          <span>{contributionPct}%</span>
        </div>
        <div
          className="balance-progress-track"
          role="progressbar"
          aria-valuenow={contributionPct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`${name} paid ${String(contributionPct)}% of total expenses`}
        >
          <div
            className={`balance-progress-fill balance-progress-fill-${statusVariant}`}
            style={{ width: `${String(contributionPct)}%` }}
          />
        </div>
      </div>

      <div className="balance-card-meta">
        <div className="balance-meta-item">
          <span className="balance-meta-label">Paid</span>
          <span className="balance-meta-value">{formatPaise(totalPaid)}</span>
        </div>
        <div className="balance-meta-item">
          <span className="balance-meta-label">Share</span>
          <span className="balance-meta-value">{formatPaise(totalOwed)}</span>
        </div>
      </div>
    </article>
  );
}
