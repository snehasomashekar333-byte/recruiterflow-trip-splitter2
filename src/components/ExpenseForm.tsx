import { useState, type SyntheticEvent } from 'react';
import { Calculator, Percent, Users } from 'lucide-react';
import {
  EXPENSE_CATEGORIES,
  type Expense,
  type Member,
  type SplitType,
} from '../types/expense';
import { formatPaise, parseScaledDecimal } from '../utils/formatCurrency';
import { splitByPercentage, splitEqually } from '../utils/splitExpense';
import {
  getTodayLocalDate,
  MAX_DESCRIPTION_LENGTH,
  TOTAL_PERCENT_BPS,
  validateExpenseForm,
  type ExpenseFormErrors,
  type ExpenseFormValues,
} from '../utils/validateExpense';

interface ExpenseFormProps {
  members: readonly Member[];
  onSubmitExpense: (expense: Expense) => void;
  onCancel: () => void;
}

function createInitialFormValues(members: readonly Member[]): ExpenseFormValues {
  const exactShares: Record<string, string> = {};
  const percentShares: Record<string, string> = {};
  for (const member of members) {
    exactShares[member.id] = '';
    percentShares[member.id] = '';
  }

  return {
    description: '',
    amount: '',
    paidBy: members[0]?.id ?? '',
    date: getTodayLocalDate(),
    category: EXPENSE_CATEGORIES[0] ?? 'Food',
    splitType: 'equal',
    equalMemberIds: members.map((member) => member.id),
    exactShares,
    percentShares,
  };
}

function createExpenseId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `exp_${String(Date.now())}_${Math.random().toString(36).slice(2, 8)}`;
}

export function ExpenseForm({
  members,
  onSubmitExpense,
  onCancel,
}: ExpenseFormProps) {
  const [values, setValues] = useState<ExpenseFormValues>(() =>
    createInitialFormValues(members),
  );
  const [errors, setErrors] = useState<ExpenseFormErrors>({});
  const [hasSubmitted, setHasSubmitted] = useState(false);

  const updateValues = (updater: (prev: ExpenseFormValues) => ExpenseFormValues) => {
    setValues((prev) => {
      const next = updater(prev);
      if (hasSubmitted) {
        const validation = validateExpenseForm(next, members);
        setErrors(validation.errors);
      }
      return next;
    });
  };

  const handleSubmit = (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    setHasSubmitted(true);

    const validation = validateExpenseForm(values, members);
    if (!validation.isValid || !validation.parsedExpenseInput) {
      setErrors(validation.errors);
      return;
    }

    const newExpense: Expense = {
      id: createExpenseId(),
      ...validation.parsedExpenseInput,
    };

    onSubmitExpense(newExpense);
  };

  // Compute live preview values using integer paise / basis points
  const parsedAmount = parseScaledDecimal(values.amount);
  const previewAmountPaise =
    parsedAmount.isValidNumber &&
    !parsedAmount.isNegative &&
    parsedAmount.scaledInteger !== null &&
    parsedAmount.scaledInteger > 0
      ? parsedAmount.scaledInteger
      : 0;

  const orderedEqualIds = members
    .map((m) => m.id)
    .filter((id) => values.equalMemberIds.includes(id));

  const equalPreviewShares = splitEqually(previewAmountPaise, orderedEqualIds);

  // Live exact total
  let exactTotalPaise = 0;
  let exactInputsValid = true;
  for (const member of members) {
    const raw = (values.exactShares[member.id] ?? '').trim();
    if (raw.length === 0) {
      continue;
    }
    const parsed = parseScaledDecimal(raw);
    if (
      !parsed.isValidNumber ||
      parsed.isNegative ||
      parsed.scaledInteger === null
    ) {
      exactInputsValid = false;
    } else {
      exactTotalPaise += parsed.scaledInteger;
    }
  }

  const exactDiffPaise = previewAmountPaise - exactTotalPaise;
  const exactCompletionPct =
    previewAmountPaise > 0
      ? Math.min(100, Math.round((exactTotalPaise / previewAmountPaise) * 100))
      : 0;

  // Live percentage total and shares
  let percentTotalBps = 0;
  let percentInputsValid = true;
  const percentMap: Record<string, number> = {};
  for (const member of members) {
    const raw = (values.percentShares[member.id] ?? '').trim();
    if (raw.length === 0) {
      percentMap[member.id] = 0;
      continue;
    }
    const parsed = parseScaledDecimal(raw);
    if (
      !parsed.isValidNumber ||
      parsed.isNegative ||
      parsed.scaledInteger === null ||
      parsed.scaledInteger > TOTAL_PERCENT_BPS
    ) {
      percentInputsValid = false;
      percentMap[member.id] = 0;
    } else {
      percentTotalBps += parsed.scaledInteger;
      percentMap[member.id] = parsed.scaledInteger / 100;
    }
  }

  const percentPreviewShares: Record<string, number> =
    percentInputsValid && percentTotalBps === TOTAL_PERCENT_BPS
      ? splitByPercentage(previewAmountPaise, percentMap)
      : Object.fromEntries(
          members.map((member) => {
            const bps = Math.round((percentMap[member.id] ?? 0) * 100);
            return [
              member.id,
              Math.trunc((previewAmountPaise * bps) / TOTAL_PERCENT_BPS),
            ];
          }),
        );

  const percentCompletionPct = Math.min(
    100,
    Math.round((percentTotalBps / TOTAL_PERCENT_BPS) * 100),
  );

  const splitOptions: {
    value: SplitType;
    label: string;
    hint: string;
    icon: typeof Users;
  }[] = [
    {
      value: 'equal',
      label: 'Equally',
      hint: 'Divide evenly across selected members',
      icon: Users,
    },
    {
      value: 'exact',
      label: 'Exact Amounts',
      hint: 'Specify rupee shares per person',
      icon: Calculator,
    },
    {
      value: 'percent',
      label: 'Percentages',
      hint: 'Assign percentage weights totaling 100%',
      icon: Percent,
    },
  ];

  return (
    <form className="expense-form card" onSubmit={handleSubmit} noValidate>
      <div className="form-section">
        <div className="form-section-header">
          <h2 className="form-section-title">Expense Details</h2>
          <p className="form-section-subtitle">
            Enter who paid, how much was spent, and when it happened.
          </p>
        </div>

        <div className="form-grid">
          {/* Description */}
          <div className="form-field form-field-full">
            <div className="label-row">
              <label htmlFor="expense-description" className="form-label">
                Description
              </label>
              <span className="char-hint">
                {values.description.trim().length}/{MAX_DESCRIPTION_LENGTH}
              </span>
            </div>
            <input
              id="expense-description"
              name="description"
              type="text"
              className={`form-input ${errors.description ? 'form-input-error' : ''}`}
              placeholder="e.g., Dinner at beach shack"
              value={values.description}
              aria-invalid={Boolean(errors.description)}
              aria-describedby={
                errors.description ? 'expense-description-error' : undefined
              }
              onChange={(event) => {
                const nextDescription = event.target.value;
                updateValues((prev) => ({
                  ...prev,
                  description: nextDescription,
                }));
              }}
            />
            {errors.description ? (
              <p
                id="expense-description-error"
                className="field-error"
                role="alert"
              >
                {errors.description}
              </p>
            ) : null}
          </div>

          {/* Amount */}
          <div className="form-field">
            <label htmlFor="expense-amount" className="form-label">
              Amount (₹)
            </label>
            <div className="input-prefix-wrap">
              <span className="input-prefix" aria-hidden="true">
                ₹
              </span>
              <input
                id="expense-amount"
                name="amount"
                type="text"
                inputMode="decimal"
                className={`form-input form-input-with-prefix ${
                  errors.amount ? 'form-input-error' : ''
                }`}
                placeholder="0.00"
                value={values.amount}
                aria-invalid={Boolean(errors.amount)}
                aria-describedby={
                  errors.amount ? 'expense-amount-error' : undefined
                }
                onChange={(event) => {
                  const nextAmount = event.target.value;
                  updateValues((prev) => ({
                    ...prev,
                    amount: nextAmount,
                  }));
                }}
              />
            </div>
            {errors.amount ? (
              <p id="expense-amount-error" className="field-error" role="alert">
                {errors.amount}
              </p>
            ) : null}
          </div>

          {/* Date */}
          <div className="form-field">
            <label htmlFor="expense-date" className="form-label">
              Date
            </label>
            <input
              id="expense-date"
              name="date"
              type="date"
              max={getTodayLocalDate()}
              className={`form-input ${errors.date ? 'form-input-error' : ''}`}
              value={values.date}
              aria-invalid={Boolean(errors.date)}
              aria-describedby={errors.date ? 'expense-date-error' : undefined}
              onChange={(event) => {
                const nextDate = event.target.value;
                updateValues((prev) => ({
                  ...prev,
                  date: nextDate,
                }));
              }}
            />
            {errors.date ? (
              <p id="expense-date-error" className="field-error" role="alert">
                {errors.date}
              </p>
            ) : null}
          </div>

          {/* Paid By */}
          <div className="form-field">
            <label htmlFor="expense-paid-by" className="form-label">
              Paid By
            </label>
            <select
              id="expense-paid-by"
              name="paidBy"
              className={`form-select ${errors.paidBy ? 'form-input-error' : ''}`}
              value={values.paidBy}
              aria-invalid={Boolean(errors.paidBy)}
              aria-describedby={
                errors.paidBy ? 'expense-paid-by-error' : undefined
              }
              onChange={(event) => {
                const nextPaidBy = event.target.value;
                updateValues((prev) => ({
                  ...prev,
                  paidBy: nextPaidBy,
                }));
              }}
            >
              <option value="">Select member</option>
              {members.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name}
                </option>
              ))}
            </select>
            {errors.paidBy ? (
              <p id="expense-paid-by-error" className="field-error" role="alert">
                {errors.paidBy}
              </p>
            ) : null}
          </div>

          {/* Category */}
          <div className="form-field">
            <label htmlFor="expense-category" className="form-label">
              Category
            </label>
            <select
              id="expense-category"
              name="category"
              className={`form-select ${errors.category ? 'form-input-error' : ''}`}
              value={values.category}
              aria-invalid={Boolean(errors.category)}
              aria-describedby={
                errors.category ? 'expense-category-error' : undefined
              }
              onChange={(event) => {
                const nextCategory = event.target.value;
                updateValues((prev) => ({
                  ...prev,
                  category: nextCategory,
                }));
              }}
            >
              <option value="">Select category</option>
              {EXPENSE_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
            {errors.category ? (
              <p
                id="expense-category-error"
                className="field-error"
                role="alert"
              >
                {errors.category}
              </p>
            ) : null}
          </div>
        </div>
      </div>

      {/* Split Type */}
      <div className="form-section">
        <div className="form-section-header">
          <h2 className="form-section-title">Split Allocation</h2>
          <p className="form-section-subtitle">
            Choose how to divide {previewAmountPaise > 0 ? formatPaise(previewAmountPaise) : 'this expense'} across trip members.
          </p>
        </div>

        <fieldset className="split-fieldset">
          <legend className="sr-only">Split Type</legend>
          <div className="split-type-cards" role="radiogroup" aria-label="Split Type">
            {splitOptions.map((option) => {
              const isSelected = values.splitType === option.value;
              const Icon = option.icon;
              return (
                <label
                  key={option.value}
                  className={`split-type-card ${
                    isSelected ? 'split-type-card-active' : ''
                  }`}
                >
                  <input
                    type="radio"
                    name="splitType"
                    value={option.value}
                    aria-label={option.label}
                    checked={isSelected}
                    onChange={() => {
                      updateValues((prev) => ({
                        ...prev,
                        splitType: option.value,
                      }));
                    }}
                  />
                  <span className="split-card-top">
                    <Icon size={16} aria-hidden="true" />
                    <span className="split-card-title">{option.label}</span>
                  </span>
                  <span className="split-card-hint">{option.hint}</span>
                </label>
              );
            })}
          </div>

          {/* Equal Split Panel */}
          {values.splitType === 'equal' ? (
            <div className="split-panel">
              <div className="split-panel-header">
                <span className="split-panel-title">
                  Select members ({orderedEqualIds.length} of {members.length}{' '}
                  selected)
                </span>
                <div className="split-quick-actions">
                  <button
                    type="button"
                    className="btn-link"
                    onClick={() => {
                      updateValues((prev) => ({
                        ...prev,
                        equalMemberIds: members.map((m) => m.id),
                      }));
                    }}
                  >
                    Select all
                  </button>
                  <button
                    type="button"
                    className="btn-link"
                    onClick={() => {
                      updateValues((prev) => ({
                        ...prev,
                        equalMemberIds: [],
                      }));
                    }}
                  >
                    Clear
                  </button>
                </div>
              </div>

              <div className="split-member-list">
                {members.map((member) => {
                  const isChecked = values.equalMemberIds.includes(member.id);
                  const sharePaise = equalPreviewShares[member.id] ?? 0;

                  return (
                    <label
                      key={member.id}
                      className={`split-member-row ${
                        isChecked ? 'split-member-row-selected' : ''
                      }`}
                    >
                      <span className="split-member-check">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={(event) => {
                            const checked = event.target.checked;
                            updateValues((prev) => {
                              const nextIds = checked
                                ? [...prev.equalMemberIds, member.id]
                                : prev.equalMemberIds.filter(
                                    (id) => id !== member.id,
                                  );
                              return {
                                ...prev,
                                equalMemberIds: nextIds,
                              };
                            });
                          }}
                        />
                        <span className="split-member-name">{member.name}</span>
                      </span>
                      <span className="split-preview-amount">
                        {formatPaise(sharePaise)}
                      </span>
                    </label>
                  );
                })}
              </div>

              {errors.equalSplit ? (
                <p className="field-error" role="alert">
                  {errors.equalSplit}
                </p>
              ) : null}
            </div>
          ) : null}

          {/* Exact Amount Split Panel */}
          {values.splitType === 'exact' ? (
            <div className="split-panel">
              <div className="split-panel-header">
                <span className="split-panel-title">
                  Enter exact amount per member
                </span>
                <span
                  className={`split-status-pill ${
                    previewAmountPaise > 0 &&
                    exactInputsValid &&
                    exactDiffPaise === 0
                      ? 'split-status-ok'
                      : 'split-status-warn'
                  }`}
                >
                  {previewAmountPaise > 0 && exactInputsValid
                    ? exactDiffPaise > 0
                      ? `${formatPaise(exactDiffPaise)} left to assign`
                      : exactDiffPaise < 0
                        ? `${formatPaise(Math.abs(exactDiffPaise))} over the expense amount`
                        : `Total assigned: ${formatPaise(exactTotalPaise)}`
                    : `Total assigned: ${formatPaise(exactTotalPaise)}`}
                </span>
              </div>

              {previewAmountPaise > 0 ? (
                <div className="split-progress-block">
                  <div className="split-progress-meta">
                    <span>Assigned: {formatPaise(exactTotalPaise)}</span>
                    <span>Target: {formatPaise(previewAmountPaise)}</span>
                  </div>
                  <div className="balance-progress-track">
                    <div
                      className={`balance-progress-fill ${
                        exactDiffPaise === 0
                          ? 'balance-progress-fill-positive'
                          : exactDiffPaise < 0
                            ? 'balance-progress-fill-negative'
                            : 'balance-progress-fill-accent'
                      }`}
                      style={{ width: `${String(exactCompletionPct)}%` }}
                    />
                  </div>
                </div>
              ) : null}

              <div className="split-member-list">
                {members.map((member) => {
                  const memberError = errors.exactMemberErrors?.[member.id];
                  const inputId = `exact-${member.id}`;

                  return (
                    <div key={member.id} className="split-input-row">
                      <label htmlFor={inputId} className="split-member-name">
                        {member.name}
                      </label>
                      <div className="split-input-control">
                        <div className="input-prefix-wrap">
                          <span className="input-prefix" aria-hidden="true">
                            ₹
                          </span>
                          <input
                            id={inputId}
                            type="text"
                            inputMode="decimal"
                            className={`form-input form-input-with-prefix form-input-compact ${
                              memberError ? 'form-input-error' : ''
                            }`}
                            placeholder="0.00"
                            value={values.exactShares[member.id] ?? ''}
                            aria-invalid={Boolean(memberError)}
                            aria-describedby={
                              memberError ? `${inputId}-error` : undefined
                            }
                            onChange={(event) => {
                              const val = event.target.value;
                              updateValues((prev) => ({
                                ...prev,
                                exactShares: {
                                  ...prev.exactShares,
                                  [member.id]: val,
                                },
                              }));
                            }}
                          />
                        </div>
                        {memberError ? (
                          <p
                            id={`${inputId}-error`}
                            className="field-error"
                            role="alert"
                          >
                            {memberError}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>

              {errors.exactSplit ? (
                <p className="field-error" role="alert">
                  {errors.exactSplit}
                </p>
              ) : null}
            </div>
          ) : null}

          {/* Percentage Split Panel */}
          {values.splitType === 'percent' ? (
            <div className="split-panel">
              <div className="split-panel-header">
                <span className="split-panel-title">
                  Enter percentage per member
                </span>
                <span
                  className={`split-status-pill ${
                    percentInputsValid && percentTotalBps === TOTAL_PERCENT_BPS
                      ? 'split-status-ok'
                      : 'split-status-warn'
                  }`}
                >
                  Total = {(percentTotalBps / 100).toFixed(2).replace(/\.00$/, '')}%
                </span>
              </div>

              <div className="split-progress-block">
                <div className="split-progress-meta">
                  <span>Completion: {percentCompletionPct}%</span>
                  <span>Target: 100%</span>
                </div>
                <div className="balance-progress-track">
                  <div
                    className={`balance-progress-fill ${
                      percentTotalBps === TOTAL_PERCENT_BPS
                        ? 'balance-progress-fill-positive'
                        : percentTotalBps > TOTAL_PERCENT_BPS
                          ? 'balance-progress-fill-negative'
                          : 'balance-progress-fill-accent'
                    }`}
                    style={{ width: `${String(percentCompletionPct)}%` }}
                  />
                </div>
              </div>

              <div className="split-member-list">
                {members.map((member) => {
                  const memberError = errors.percentMemberErrors?.[member.id];
                  const inputId = `percent-${member.id}`;
                  const sharePaise = percentPreviewShares[member.id] ?? 0;

                  return (
                    <div key={member.id} className="split-input-row">
                      <label htmlFor={inputId} className="split-member-name">
                        {member.name}
                      </label>
                      <div className="split-percent-right">
                        <span className="split-preview-amount">
                          {formatPaise(sharePaise)}
                        </span>
                        <div className="split-input-control">
                          <div className="input-suffix-wrap">
                            <input
                              id={inputId}
                              type="text"
                              inputMode="decimal"
                              className={`form-input form-input-with-suffix form-input-compact ${
                                memberError ? 'form-input-error' : ''
                              }`}
                              placeholder="0"
                              value={values.percentShares[member.id] ?? ''}
                              aria-invalid={Boolean(memberError)}
                              aria-describedby={
                                memberError ? `${inputId}-error` : undefined
                              }
                              onChange={(event) => {
                                const val = event.target.value;
                                updateValues((prev) => ({
                                  ...prev,
                                  percentShares: {
                                    ...prev.percentShares,
                                    [member.id]: val,
                                  },
                                }));
                              }}
                            />
                            <span className="input-suffix" aria-hidden="true">
                              %
                            </span>
                          </div>
                          {memberError ? (
                            <p
                              id={`${inputId}-error`}
                              className="field-error"
                              role="alert"
                            >
                              {memberError}
                            </p>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {errors.percentSplit ? (
                <p className="field-error" role="alert">
                  {errors.percentSplit}
                </p>
              ) : null}
            </div>
          ) : null}
        </fieldset>
      </div>

      <div className="form-actions">
        <button type="button" className="btn btn-secondary" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="btn btn-primary">
          Save Expense
        </button>
      </div>
    </form>
  );
}
