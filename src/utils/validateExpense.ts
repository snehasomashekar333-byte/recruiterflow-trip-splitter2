import {
  EXPENSE_CATEGORIES,
  type Expense,
  type ExpenseCategory,
  type Member,
  type SplitType,
} from '../types/expense';
import { formatPaise, parseScaledDecimal } from './formatCurrency';

export const MAX_DESCRIPTION_LENGTH = 60;
export const MAX_AMOUNT_PAISE = 100_000_000; // ₹10,00,000.00
export const TOTAL_PERCENT_BPS = 10_000; // 100.00%

export interface ExpenseFormValues {
  description: string;
  amount: string;
  paidBy: string;
  date: string;
  category: string;
  splitType: SplitType;
  equalMemberIds: string[];
  exactShares: Record<string, string>;
  percentShares: Record<string, string>;
}

export interface ExpenseFormErrors {
  description?: string;
  amount?: string;
  paidBy?: string;
  date?: string;
  category?: string;
  equalSplit?: string;
  exactSplit?: string;
  exactMemberErrors?: Record<string, string>;
  percentSplit?: string;
  percentMemberErrors?: Record<string, string>;
}

export interface ValidationResult {
  isValid: boolean;
  errors: ExpenseFormErrors;
  parsedExpenseInput?: Omit<Expense, 'id'>;
}

export function getTodayLocalDate(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${String(year)}-${month}-${day}`;
}

function isValidCalendarDate(dateStr: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!match) {
    return false;
  }
  const year = Number.parseInt(match[1] ?? '', 10);
  const month = Number.parseInt(match[2] ?? '', 10);
  const day = Number.parseInt(match[3] ?? '', 10);

  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }

  const probe = new Date(year, month - 1, day);
  return (
    probe.getFullYear() === year &&
    probe.getMonth() === month - 1 &&
    probe.getDate() === day
  );
}

function isExpenseCategory(value: string): value is ExpenseCategory {
  return (EXPENSE_CATEGORIES as readonly string[]).includes(value);
}

export function validateExpenseForm(
  values: ExpenseFormValues,
  members: readonly Member[],
  todayDate: string = getTodayLocalDate(),
): ValidationResult {
  const errors: ExpenseFormErrors = {};
  const validMemberIds = new Set(members.map((m) => m.id));

  // 1. Description
  const trimmedDescription = values.description.trim();
  if (trimmedDescription.length === 0) {
    errors.description = 'Description is required';
  } else if (trimmedDescription.length > MAX_DESCRIPTION_LENGTH) {
    errors.description = `Description must be ${String(MAX_DESCRIPTION_LENGTH)} characters or fewer`;
  }

  // 2. Amount
  let amountPaise: number | null = null;
  const trimmedAmount = values.amount.trim();
  if (trimmedAmount.length === 0) {
    errors.amount = 'Amount is required';
  } else {
    const parsedAmount = parseScaledDecimal(trimmedAmount);
    if (!parsedAmount.isValidNumber) {
      errors.amount = 'Enter a valid amount';
    } else if (parsedAmount.isNegative) {
      errors.amount = 'Amount must be more than ₹0';
    } else if (parsedAmount.decimalPlaces > 2 || parsedAmount.scaledInteger === null) {
      errors.amount = 'Amount can have at most 2 decimal places';
    } else if (parsedAmount.scaledInteger <= 0) {
      errors.amount = 'Amount must be more than ₹0';
    } else if (parsedAmount.scaledInteger > MAX_AMOUNT_PAISE) {
      errors.amount = 'Amount cannot exceed ₹10,00,000.00';
    } else {
      amountPaise = parsedAmount.scaledInteger;
    }
  }

  // 3. Paid By
  if (values.paidBy.trim().length === 0) {
    errors.paidBy = 'Paid by is required';
  } else if (!validMemberIds.has(values.paidBy)) {
    errors.paidBy = 'Select a valid member';
  }

  // 4. Date
  const trimmedDate = values.date.trim();
  if (trimmedDate.length === 0) {
    errors.date = 'Date is required';
  } else if (!isValidCalendarDate(trimmedDate)) {
    errors.date = 'Enter a valid date';
  } else if (trimmedDate > todayDate) {
    errors.date = 'Date cannot be in the future';
  }

  // 5. Category
  let validCategory: ExpenseCategory | null = null;
  if (values.category.trim().length === 0) {
    errors.category = 'Category is required';
  } else if (!isExpenseCategory(values.category)) {
    errors.category = 'Select a valid category';
  } else {
    validCategory = values.category;
  }

  // 6. Split Validation
  let validatedSplit: Expense['split'] | null = null;

  if (values.splitType === 'equal') {
    const orderedUniqueIds = members
      .map((m) => m.id)
      .filter((id) => values.equalMemberIds.includes(id));

    if (orderedUniqueIds.length === 0) {
      errors.equalSplit = 'Select at least one member to split equally';
    } else {
      validatedSplit = {
        type: 'equal',
        memberIds: orderedUniqueIds,
      };
    }
  } else if (values.splitType === 'exact') {
    const exactMemberErrors: Record<string, string> = {};
    const exactPaiseByMember: Record<string, number> = {};
    let totalExactPaise = 0;

    for (const member of members) {
      const rawShare = (values.exactShares[member.id] ?? '').trim();
      if (rawShare.length === 0) {
        exactPaiseByMember[member.id] = 0;
        continue;
      }

      const parsed = parseScaledDecimal(rawShare);
      if (!parsed.isValidNumber) {
        exactMemberErrors[member.id] = 'Enter a valid amount';
      } else if (parsed.isNegative) {
        exactMemberErrors[member.id] = 'Amount must be ₹0 or more';
      } else if (parsed.decimalPlaces > 2 || parsed.scaledInteger === null) {
        exactMemberErrors[member.id] = 'At most 2 decimal places';
      } else {
        exactPaiseByMember[member.id] = parsed.scaledInteger;
        totalExactPaise += parsed.scaledInteger;
      }
    }

    if (Object.keys(exactMemberErrors).length > 0) {
      errors.exactMemberErrors = exactMemberErrors;
    }

    if (amountPaise !== null && Object.keys(exactMemberErrors).length === 0) {
      const diff = amountPaise - totalExactPaise;
      if (diff > 0) {
        errors.exactSplit = `${formatPaise(diff)} left to assign`;
      } else if (diff < 0) {
        errors.exactSplit = `${formatPaise(Math.abs(diff))} over the expense amount`;
      }
    }

    if (
      Object.keys(exactMemberErrors).length === 0 &&
      errors.exactSplit === undefined &&
      amountPaise !== null
    ) {
      const nonZeroShares: Record<string, number> = {};
      for (const member of members) {
        const share = exactPaiseByMember[member.id] ?? 0;
        if (share > 0) {
          nonZeroShares[member.id] = share;
        }
      }
      validatedSplit = {
        type: 'exact',
        shares: nonZeroShares,
      };
    }
  } else {
    // Percentage split
    const percentMemberErrors: Record<string, string> = {};
    const percentByMember: Record<string, number> = {};
    let totalBps = 0;

    for (const member of members) {
      const rawPct = (values.percentShares[member.id] ?? '').trim();
      if (rawPct.length === 0) {
        percentByMember[member.id] = 0;
        continue;
      }

      const parsed = parseScaledDecimal(rawPct);
      if (!parsed.isValidNumber) {
        percentMemberErrors[member.id] = 'Enter a valid percentage';
      } else if (parsed.isNegative) {
        percentMemberErrors[member.id] = 'Must be between 0% and 100%';
      } else if (parsed.decimalPlaces > 2 || parsed.scaledInteger === null) {
        percentMemberErrors[member.id] = 'At most 2 decimal places';
      } else if (parsed.scaledInteger > TOTAL_PERCENT_BPS) {
        percentMemberErrors[member.id] = 'Must be between 0% and 100%';
      } else {
        totalBps += parsed.scaledInteger;
        percentByMember[member.id] = parsed.scaledInteger / 100;
      }
    }

    if (Object.keys(percentMemberErrors).length > 0) {
      errors.percentMemberErrors = percentMemberErrors;
    } else if (totalBps !== TOTAL_PERCENT_BPS) {
      const totalPercentDisplay = (totalBps / 100).toFixed(2).replace(/\.00$/, '');
      errors.percentSplit = `Percentages must add up to 100% (currently ${totalPercentDisplay}%)`;
    }

    if (
      Object.keys(percentMemberErrors).length === 0 &&
      errors.percentSplit === undefined
    ) {
      const nonZeroPercentShares: Record<string, number> = {};
      for (const member of members) {
        const pct = percentByMember[member.id] ?? 0;
        if (pct > 0) {
          nonZeroPercentShares[member.id] = pct;
        }
      }
      validatedSplit = {
        type: 'percent',
        shares: nonZeroPercentShares,
      };
    }
  }

  const hasErrors = Object.keys(errors).length > 0;
  if (
    hasErrors ||
    amountPaise === null ||
    validCategory === null ||
    validatedSplit === null
  ) {
    return {
      isValid: false,
      errors,
    };
  }

  return {
    isValid: true,
    errors: {},
    parsedExpenseInput: {
      description: trimmedDescription,
      amount: amountPaise,
      paidBy: values.paidBy,
      date: trimmedDate,
      category: validCategory,
      split: validatedSplit,
    },
  };
}
