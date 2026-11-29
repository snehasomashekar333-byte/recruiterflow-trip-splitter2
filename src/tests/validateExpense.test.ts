import { describe, expect, it } from 'vitest';
import { getSampleMembers } from '../utils/storage';
import {
  validateExpenseForm,
  type ExpenseFormValues,
} from '../utils/validateExpense';

const members = getSampleMembers();
const TODAY = '2026-11-28';

function makeValidValues(
  overrides: Partial<ExpenseFormValues> = {},
): ExpenseFormValues {
  return {
    description: 'Team lunch',
    amount: '1500.00',
    paidBy: 'm1',
    date: '2026-11-28',
    category: 'Food',
    splitType: 'equal',
    equalMemberIds: ['m1', 'm2', 'm3'],
    exactShares: {
      m1: '',
      m2: '',
      m3: '',
      m4: '',
      m5: '',
    },
    percentShares: {
      m1: '',
      m2: '',
      m3: '',
      m4: '',
      m5: '',
    },
    ...overrides,
  };
}

describe('Expense form validation', () => {
  it('rejects empty or over-60-char descriptions', () => {
    const emptyResult = validateExpenseForm(
      makeValidValues({ description: '   ' }),
      members,
      TODAY,
    );
    expect(emptyResult.isValid).toBe(false);
    expect(emptyResult.errors.description).toBe('Description is required');

    const longResult = validateExpenseForm(
      makeValidValues({ description: 'a'.repeat(61) }),
      members,
      TODAY,
    );
    expect(longResult.isValid).toBe(false);
    expect(longResult.errors.description).toContain('60 characters');
  });

  it('rejects invalid, negative, zero, over-limit, and >2-decimal amounts', () => {
    const negativeResult = validateExpenseForm(
      makeValidValues({ amount: '-250' }),
      members,
      TODAY,
    );
    expect(negativeResult.isValid).toBe(false);
    expect(negativeResult.errors.amount).toBe('Amount must be more than ₹0');

    const zeroResult = validateExpenseForm(
      makeValidValues({ amount: '0' }),
      members,
      TODAY,
    );
    expect(zeroResult.isValid).toBe(false);
    expect(zeroResult.errors.amount).toBe('Amount must be more than ₹0');

    const overMaxResult = validateExpenseForm(
      makeValidValues({ amount: '1000000.01' }),
      members,
      TODAY,
    );
    expect(overMaxResult.isValid).toBe(false);
    expect(overMaxResult.errors.amount).toContain('10,00,000.00');

    const threeDecimalResult = validateExpenseForm(
      makeValidValues({ amount: '100.123' }),
      members,
      TODAY,
    );
    expect(threeDecimalResult.isValid).toBe(false);
    expect(threeDecimalResult.errors.amount).toContain('2 decimal places');
  });

  it('rejects missing, malformed, and future dates', () => {
    const emptyDate = validateExpenseForm(
      makeValidValues({ date: '' }),
      members,
      TODAY,
    );
    expect(emptyDate.isValid).toBe(false);
    expect(emptyDate.errors.date).toBe('Date is required');

    const futureDate = validateExpenseForm(
      makeValidValues({ date: '2026-11-29' }),
      members,
      TODAY,
    );
    expect(futureDate.isValid).toBe(false);
    expect(futureDate.errors.date).toBe('Date cannot be in the future');
  });

  it('rejects invalid paidBy and category values', () => {
    const result = validateExpenseForm(
      makeValidValues({ paidBy: 'unknown', category: 'InvalidCategory' }),
      members,
      TODAY,
    );
    expect(result.isValid).toBe(false);
    expect(result.errors.paidBy).toBe('Select a valid member');
    expect(result.errors.category).toBe('Select a valid category');
  });

  it('rejects equal split with no members selected', () => {
    const result = validateExpenseForm(
      makeValidValues({ splitType: 'equal', equalMemberIds: [] }),
      members,
      TODAY,
    );
    expect(result.isValid).toBe(false);
    expect(result.errors.equalSplit).toBe(
      'Select at least one member to split equally',
    );
  });

  it('validates exact split amounts for negatives and exact sum match', () => {
    const underResult = validateExpenseForm(
      makeValidValues({
        amount: '1000',
        splitType: 'exact',
        exactShares: { m1: '500', m2: '300', m3: '100', m4: '0', m5: '0' },
      }),
      members,
      TODAY,
    );
    expect(underResult.isValid).toBe(false);
    expect(underResult.errors.exactSplit).toBe('₹100.00 left to assign');

    const overResult = validateExpenseForm(
      makeValidValues({
        amount: '1000',
        splitType: 'exact',
        exactShares: { m1: '600', m2: '300', m3: '200', m4: '0', m5: '0' },
      }),
      members,
      TODAY,
    );
    expect(overResult.isValid).toBe(false);
    expect(overResult.errors.exactSplit).toBe('₹100.00 over the expense amount');

    const negativeMemberResult = validateExpenseForm(
      makeValidValues({
        amount: '1000',
        splitType: 'exact',
        exactShares: { m1: '-10', m2: '1010', m3: '0', m4: '0', m5: '0' },
      }),
      members,
      TODAY,
    );
    expect(negativeMemberResult.isValid).toBe(false);
    expect(negativeMemberResult.errors.exactMemberErrors?.['m1']).toBe(
      'Amount must be ₹0 or more',
    );
  });

  it('validates percentage splits for range, decimal precision, and 100% sum', () => {
    const sumMismatch = validateExpenseForm(
      makeValidValues({
        splitType: 'percent',
        percentShares: { m1: '50', m2: '30', m3: '10', m4: '0', m5: '0' },
      }),
      members,
      TODAY,
    );
    expect(sumMismatch.isValid).toBe(false);
    expect(sumMismatch.errors.percentSplit).toContain('100%');

    const outOfRange = validateExpenseForm(
      makeValidValues({
        splitType: 'percent',
        percentShares: { m1: '105', m2: '-5', m3: '0', m4: '0', m5: '0' },
      }),
      members,
      TODAY,
    );
    expect(outOfRange.isValid).toBe(false);
    expect(outOfRange.errors.percentMemberErrors?.['m1']).toBe(
      'Must be between 0% and 100%',
    );
    expect(outOfRange.errors.percentMemberErrors?.['m2']).toBe(
      'Must be between 0% and 100%',
    );

    const validPercent = validateExpenseForm(
      makeValidValues({
        amount: '1499.99',
        splitType: 'percent',
        percentShares: {
          m1: '33.33',
          m2: '33.33',
          m3: '33.34',
          m4: '0',
          m5: '0',
        },
      }),
      members,
      TODAY,
    );
    expect(validPercent.isValid).toBe(true);
    expect(validPercent.parsedExpenseInput?.amount).toBe(149999);
    expect(validPercent.parsedExpenseInput?.split).toEqual({
      type: 'percent',
      shares: {
        m1: 33.33,
        m2: 33.33,
        m3: 33.34,
      },
    });
  });
});
