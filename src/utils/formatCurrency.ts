const indianCurrencyFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const indianNumberFormatter = new Intl.NumberFormat('en-IN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export interface ParsedDecimalResult {
  isValidNumber: boolean;
  isNegative: boolean;
  decimalPlaces: number;
  scaledInteger: number | null;
}

/**
 * Formats an integer paise value into Indian Rupee currency format (e.g., ₹1,00,000.00).
 * Always formats the magnitude when used for positive/negative balance phrasing,
 * or includes the negative sign when negative and showSign is true.
 */
export function formatPaise(paise: number): string {
  const safePaise = Math.trunc(paise);
  const wholeRupees = Math.trunc(safePaise / 100);
  const remPaise = Math.abs(safePaise % 100);
  const value = wholeRupees + (safePaise < 0 ? -remPaise : remPaise) / 100;
  return indianCurrencyFormatter.format(value);
}

/**
 * Formats an integer paise value without the currency symbol (e.g., 1,000.00).
 */
export function formatPaiseNumber(paise: number): string {
  const safePaise = Math.trunc(paise);
  const wholeRupees = Math.trunc(safePaise / 100);
  const remPaise = Math.abs(safePaise % 100);
  const value = wholeRupees + (safePaise < 0 ? -remPaise : remPaise) / 100;
  return indianNumberFormatter.format(value);
}

/**
 * Parses a decimal string with scale=100 into an exact integer (e.g. rupees -> paise, or percent -> basis points)
 * using integer string arithmetic rather than floating-point multiplication.
 */
export function parseScaledDecimal(rawInput: string): ParsedDecimalResult {
  const trimmed = rawInput.trim();
  if (trimmed.length === 0) {
    return {
      isValidNumber: false,
      isNegative: false,
      decimalPlaces: 0,
      scaledInteger: null,
    };
  }

  // Validate comma placement if commas are used (disallow leading, trailing, or consecutive commas)
  if (trimmed.includes(',') && !/^-?\d+(?:,\d+)+(?:\.\d*)?$/.test(trimmed)) {
    return {
      isValidNumber: false,
      isNegative: false,
      decimalPlaces: 0,
      scaledInteger: null,
    };
  }

  const cleaned = trimmed.replaceAll(',', '');
  const match = /^(-)?(\d+)(?:\.(\d*))?$/.exec(cleaned);
  if (!match) {
    return {
      isValidNumber: false,
      isNegative: false,
      decimalPlaces: 0,
      scaledInteger: null,
    };
  }

  const signStr = match[1];
  const intStr = match[2] ?? '0';
  const fracStr = match[3] ?? '';

  // Reject trailing dot without fractional digits such as "100."
  if (cleaned.endsWith('.')) {
    return {
      isValidNumber: false,
      isNegative: signStr === '-',
      decimalPlaces: 0,
      scaledInteger: null,
    };
  }

  const isNegative = signStr === '-';
  const decimalPlaces = fracStr.length;

  if (decimalPlaces > 2) {
    return {
      isValidNumber: true,
      isNegative,
      decimalPlaces,
      scaledInteger: null,
    };
  }

  const wholePart = Number.parseInt(intStr, 10);
  const paddedFrac = fracStr.padEnd(2, '0');
  const fracPart = Number.parseInt(paddedFrac, 10);

  if (!Number.isSafeInteger(wholePart) || !Number.isSafeInteger(fracPart)) {
    return {
      isValidNumber: false,
      isNegative,
      decimalPlaces,
      scaledInteger: null,
    };
  }

  const magnitude = wholePart * 100 + fracPart;
  const scaledInteger = isNegative ? -magnitude : magnitude;

  return {
    isValidNumber: true,
    isNegative: scaledInteger < 0 || (isNegative && magnitude > 0),
    decimalPlaces,
    scaledInteger,
  };
}

/**
 * Parses an Indian Rupee input string directly into integer paise.
 * Returns null if the input is invalid or exceeds 2 decimal places.
 */
export function parseRupeesToPaise(rawInput: string): number | null {
  const parsed = parseScaledDecimal(rawInput);
  if (!parsed.isValidNumber || parsed.scaledInteger === null) {
    return null;
  }
  return parsed.scaledInteger;
}

/**
 * Converts integer paise to a plain decimal string suitable for controlled numeric inputs.
 */
export function paiseToInputValue(paise: number): string {
  const safePaise = Math.trunc(paise);
  const absPaise = Math.abs(safePaise);
  const rupees = Math.trunc(absPaise / 100);
  const rem = absPaise % 100;
  const prefix = safePaise < 0 ? '-' : '';
  if (rem === 0) {
    return `${prefix}${String(rupees)}`;
  }
  return `${prefix}${String(rupees)}.${String(rem).padStart(2, '0')}`;
}
