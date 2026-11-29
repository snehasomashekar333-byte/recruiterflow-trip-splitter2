import { useMemo } from 'react';
import { useAppSelector } from '../app/hooks';
import { CategoryIcon } from '../components/CategoryIcon';
import { EmptyState } from '../components/EmptyState';
import type { ExpenseCategory } from '../types/expense';
import {
  computeCategoryBreakdown,
  computeFinancialOverview,
  computeHighestExpenses,
  computeMemberStats,
} from '../utils/analytics';
import { formatPaise } from '../utils/formatCurrency';
import { formatDisplayDate, getAvatarTone } from '../utils/formatDisplay';

const CATEGORY_COLORS: Record<ExpenseCategory, string> = {
  Food: '#f97316',
  Travel: '#3b82f6',
  Stay: '#8b5cf6',
  Activities: '#10b981',
  Other: '#64748b',
};

export function AnalyticsPage() {
  const members = useAppSelector((state) => state.expenses.members);
  const expenses = useAppSelector((state) => state.expenses.expenses);

  const overview = useMemo(
    () => computeFinancialOverview(expenses),
    [expenses],
  );
  const categoryBreakdown = useMemo(
    () => computeCategoryBreakdown(expenses),
    [expenses],
  );
  const highestExpenses = useMemo(
    () => computeHighestExpenses(expenses, 5),
    [expenses],
  );
  const memberStats = useMemo(
    () => computeMemberStats(members, expenses),
    [members, expenses],
  );

  const memberNameById = useMemo(
    () => new Map(members.map((m) => [m.id, m.name])),
    [members],
  );

  const sortedCategories = useMemo(
    () => [...categoryBreakdown].sort((a, b) => b.totalPaise - a.totalPaise),
    [categoryBreakdown],
  );

  const maxPaidPaise = useMemo(
    () =>
      memberStats.reduce((max, stat) => Math.max(max, stat.totalPaid), 0),
    [memberStats],
  );

  // SVG Donut chart geometry
  const radius = 70;
  const circumference = 2 * Math.PI * radius;

  const donutSegments = useMemo(() => {
    if (overview.totalPaise <= 0) {
      return [];
    }
    let accumulatedLength = 0;
    return categoryBreakdown
      .filter((item) => item.totalPaise > 0)
      .map((item) => {
        const segmentLength =
          (item.totalPaise / overview.totalPaise) * circumference;
        const dashOffset = -accumulatedLength;
        accumulatedLength += segmentLength;
        return {
          ...item,
          segmentLength,
          dashOffset,
          color: CATEGORY_COLORS[item.category],
        };
      });
  }, [categoryBreakdown, overview.totalPaise, circumference]);

  return (
    <div className="page-stack">
      <section className="page-header">
        <div>
          <h1 className="page-title">Spending Analytics</h1>
          <p className="page-subtitle">
            Category breakdown, top expenses, and member contribution trends.
          </p>
        </div>
      </section>

      {expenses.length === 0 ? (
        <div className="card">
          <EmptyState
            title="No expenses yet"
            description="Add shared trip expenses to unlock category breakdowns and spending insights."
            actionLabel="Add your first expense"
            actionTo="/expenses/new"
          />
        </div>
      ) : (
        <div className="analytics-grid">
          {/* Category Breakdown Donut */}
          <section className="card analytics-card" aria-labelledby="cat-breakdown-title">
            <div className="card-header-row">
              <div>
                <h2 id="cat-breakdown-title" className="section-title">
                  Category Breakdown
                </h2>
                <p className="card-subtitle">Share of total trip spending</p>
              </div>
            </div>

            <div className="donut-layout">
              <div className="donut-svg-wrap">
                <svg
                  viewBox="0 0 200 200"
                  className="donut-svg"
                  role="img"
                  aria-label="Category spending distribution donut chart"
                >
                  <circle
                    cx="100"
                    cy="100"
                    r={radius}
                    fill="none"
                    stroke="#e2e8f0"
                    strokeWidth="24"
                  />
                  {donutSegments.map((seg) => (
                    <circle
                      key={seg.category}
                      cx="100"
                      cy="100"
                      r={radius}
                      fill="none"
                      stroke={seg.color}
                      strokeWidth="24"
                      strokeDasharray={`${String(seg.segmentLength)} ${String(
                        circumference,
                      )}`}
                      strokeDashoffset={seg.dashOffset}
                      transform="rotate(-90 100 100)"
                    />
                  ))}
                  <text
                    x="100"
                    y="94"
                    textAnchor="middle"
                    className="donut-center-label"
                  >
                    Total Spend
                  </text>
                  <text
                    x="100"
                    y="114"
                    textAnchor="middle"
                    className="donut-center-value"
                  >
                    {formatPaise(overview.totalPaise)}
                  </text>
                </svg>
              </div>

              <ul className="donut-legend">
                {categoryBreakdown.map((item) => (
                  <li key={item.category} className="donut-legend-row">
                    <span className="donut-legend-label">
                      <span
                        className="legend-dot"
                        style={{
                          backgroundColor: CATEGORY_COLORS[item.category],
                        }}
                        aria-hidden="true"
                      />
                      <span>{item.category}</span>
                    </span>
                    <span className="donut-legend-values">
                      <span>{item.percentage}%</span>
                      <strong>{formatPaise(item.totalPaise)}</strong>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* Spending Distribution */}
          <section className="card analytics-card" aria-labelledby="dist-title">
            <div className="card-header-row">
              <div>
                <h2 id="dist-title" className="section-title">
                  Spending Distribution
                </h2>
                <p className="card-subtitle">
                  Ranked by total category expenditure
                </p>
              </div>
            </div>

            <div className="distribution-list">
              {sortedCategories.map((item) => (
                <div key={item.category} className="distribution-item">
                  <div className="distribution-label-row">
                    <span className="distribution-name">
                      <CategoryIcon category={item.category} size={14} />
                      <span>{item.category}</span>
                      <span className="distribution-count">
                        ({item.count} {item.count === 1 ? 'item' : 'items'})
                      </span>
                    </span>
                    <span className="distribution-amount">
                      {formatPaise(item.totalPaise)} · {item.percentage}%
                    </span>
                  </div>
                  <div className="balance-progress-track">
                    <div
                      className="balance-progress-fill"
                      style={{
                        width: `${String(item.percentage)}%`,
                        backgroundColor: CATEGORY_COLORS[item.category],
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Top 5 Highest Expenses */}
          <section className="card analytics-card" aria-labelledby="highest-title">
            <div className="card-header-row">
              <div>
                <h2 id="highest-title" className="section-title">
                  Highest Expenses
                </h2>
                <p className="card-subtitle">Top 5 largest recorded items</p>
              </div>
            </div>

            <ol className="highest-list">
              {highestExpenses.map((expense, index) => (
                <li key={expense.id} className="highest-item">
                  <div className="highest-left">
                    <span className="highest-rank">{index + 1}</span>
                    <div className="recent-info">
                      <span className="recent-desc">{expense.description}</span>
                      <span className="recent-meta">
                        {expense.category} · Paid by{' '}
                        {memberNameById.get(expense.paidBy) ?? 'Unknown'} ·{' '}
                        {formatDisplayDate(expense.date)}
                      </span>
                    </div>
                  </div>
                  <strong className="recent-amount">
                    {formatPaise(expense.amount)}
                  </strong>
                </li>
              ))}
            </ol>
          </section>

          {/* Member Contributions */}
          <section className="card analytics-card" aria-labelledby="contrib-title">
            <div className="card-header-row">
              <div>
                <h2 id="contrib-title" className="section-title">
                  Member Contributions
                </h2>
                <p className="card-subtitle">
                  Total paid vs. share owed per member
                </p>
              </div>
            </div>

            <div className="distribution-list">
              {memberStats.map((stat) => {
                const barWidth =
                  maxPaidPaise > 0
                    ? Math.round((stat.totalPaid / maxPaidPaise) * 100)
                    : 0;
                const shareOfTotal =
                  overview.totalPaise > 0
                    ? Math.round((stat.totalPaid / overview.totalPaise) * 100)
                    : 0;

                return (
                  <div key={stat.memberId} className="distribution-item">
                    <div className="distribution-label-row">
                      <span className="distribution-name">
                        <span
                          className={`mini-avatar ${getAvatarTone(stat.memberId)}`}
                          aria-hidden="true"
                        >
                          {stat.name.charAt(0)}
                        </span>
                        <span>{stat.name}</span>
                      </span>
                      <span className="distribution-amount">
                        {formatPaise(stat.totalPaid)} ({shareOfTotal}%)
                      </span>
                    </div>
                    <div className="balance-progress-track">
                      <div
                        className="balance-progress-fill balance-progress-fill-accent"
                        style={{ width: `${String(barWidth)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
