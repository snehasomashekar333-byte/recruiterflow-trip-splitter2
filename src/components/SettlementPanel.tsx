import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { formatPaise } from '../utils/formatCurrency';
import { getAvatarTone } from '../utils/formatDisplay';
import type { SettlementSuggestion } from '../utils/settlements';

interface SettlementPanelProps {
  suggestions: readonly SettlementSuggestion[];
  hasExpenses: boolean;
}

export function SettlementPanel({
  suggestions,
  hasExpenses,
}: SettlementPanelProps) {
  return (
    <div className="card settlement-card">
      <div className="card-header-row">
        <div>
          <h2 className="section-title">Settlement Suggestions</h2>
          <p className="card-subtitle">
            Suggested payments to settle balances — not recorded as transactions.
          </p>
        </div>
        {suggestions.length > 0 ? (
          <span className="badge-pill">
            {suggestions.length} {suggestions.length === 1 ? 'transfer' : 'transfers'}
          </span>
        ) : null}
      </div>

      {!hasExpenses || suggestions.length === 0 ? (
        <div className="settlement-empty">
          <CheckCircle2 size={18} aria-hidden="true" />
          <span>Everyone is settled up. No payments needed.</span>
        </div>
      ) : (
        <ul className="settlement-list">
          {suggestions.map((item) => (
            <li
              key={`${item.fromMemberId}-${item.toMemberId}`}
              className="settlement-item"
            >
              <div className="settlement-parties">
                <span className="settlement-party">
                  <span
                    className={`mini-avatar ${getAvatarTone(item.fromMemberId)}`}
                    aria-hidden="true"
                  >
                    {item.fromName.charAt(0)}
                  </span>
                  <strong>{item.fromName}</strong>
                </span>
                <span className="settlement-arrow" aria-hidden="true">
                  <ArrowRight size={14} />
                  <span>pays</span>
                </span>
                <span className="settlement-party">
                  <span
                    className={`mini-avatar ${getAvatarTone(item.toMemberId)}`}
                    aria-hidden="true"
                  >
                    {item.toName.charAt(0)}
                  </span>
                  <strong>{item.toName}</strong>
                </span>
              </div>
              <span className="settlement-amount">
                {formatPaise(item.amountPaise)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
