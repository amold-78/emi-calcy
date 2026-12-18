export type TenureUnit = "years" | "months";
export type CurrencyCode = "INR" | "USD" | "EUR" | "GBP";
export type ThemeMode = "light" | "dark";

export interface LoanFormInput {
  amount: string;
  rate: string;
  tenure: string;
  tenureUnit: TenureUnit;
  currency: CurrencyCode;
}

export interface ValidatedLoanParams {
  principal: number;
  annualRate: number;
  tenureValue: number;
  tenureUnit: TenureUnit;
  months: number;
  currency: CurrencyCode;
}

export interface FieldErrors {
  amount?: string;
  rate?: string;
  tenure?: string;
}

export interface EmiResult {
  principal: number;
  annualRate: number;
  months: number;
  monthlyEmi: number;
  totalPayment: number;
  totalInterest: number;
  principalShare: number;
  interestShare: number;
}

export interface YearlyScheduleRow {
  year: number;
  monthsCount: number;
  openingBalance: number;
  principalPaid: number;
  interestPaid: number;
  totalPaid: number;
  closingBalance: number;
}

export type CalculationState =
  | { kind: "empty" }
  | { kind: "loading" }
  | { kind: "error"; errors: FieldErrors }
  | { kind: "ready"; params: ValidatedLoanParams; result: EmiResult };

export interface CurrencyConfig {
  code: CurrencyCode;
  label: string;
  symbol: string;
  locale: string;
  sliderMin: number;
  sliderMax: number;
  sliderStep: number;
  sampleAmount: string;
}

export const LIMITS = {
  minAmount: 1,
  maxAmount: 1_000_000_000,
  minRate: 0,
  maxRate: 100,
  minTenure: 1,
  maxTenureYears: 50,
  maxTenureMonths: 600,
} as const;

export const CURRENCY_CONFIG = {
  INR: {
    code: "INR",
    label: "INR (₹)",
    symbol: "₹",
    locale: "en-IN",
    sliderMin: 10_000,
    sliderMax: 10_000_000,
    sliderStep: 10_000,
    sampleAmount: "500000",
  },
  USD: {
    code: "USD",
    label: "USD ($)",
    symbol: "$",
    locale: "en-US",
    sliderMin: 1_000,
    sliderMax: 1_000_000,
    sliderStep: 1_000,
    sampleAmount: "25000",
  },
  EUR: {
    code: "EUR",
    label: "EUR (€)",
    symbol: "€",
    locale: "en-IE",
    sliderMin: 1_000,
    sliderMax: 1_000_000,
    sliderStep: 1_000,
    sampleAmount: "25000",
  },
  GBP: {
    code: "GBP",
    label: "GBP (£)",
    symbol: "£",
    locale: "en-GB",
    sliderMin: 1_000,
    sliderMax: 1_000_000,
    sliderStep: 1_000,
    sampleAmount: "20000",
  },
} satisfies Record<CurrencyCode, CurrencyConfig>;

export const CURRENCY_LIST: readonly CurrencyConfig[] = Object.values(CURRENCY_CONFIG);

export interface AmountPreset {
  value: string;
  label: string;
  accessibleLabel: string;
}

export const AMOUNT_PRESETS = {
  INR: [
    { value: "100000", label: "₹1L", accessibleLabel: "Set loan amount to 1 lakh rupees" },
    { value: "500000", label: "₹5L", accessibleLabel: "Set loan amount to 5 lakh rupees" },
    { value: "1000000", label: "₹10L", accessibleLabel: "Set loan amount to 10 lakh rupees" },
    { value: "2500000", label: "₹25L", accessibleLabel: "Set loan amount to 25 lakh rupees" },
    { value: "5000000", label: "₹50L", accessibleLabel: "Set loan amount to 50 lakh rupees" },
  ],
  USD: [
    { value: "5000", label: "$5k", accessibleLabel: "Set loan amount to 5 thousand dollars" },
    { value: "10000", label: "$10k", accessibleLabel: "Set loan amount to 10 thousand dollars" },
    { value: "25000", label: "$25k", accessibleLabel: "Set loan amount to 25 thousand dollars" },
    { value: "50000", label: "$50k", accessibleLabel: "Set loan amount to 50 thousand dollars" },
    { value: "100000", label: "$100k", accessibleLabel: "Set loan amount to 100 thousand dollars" },
  ],
  EUR: [
    { value: "5000", label: "€5k", accessibleLabel: "Set loan amount to 5 thousand euros" },
    { value: "10000", label: "€10k", accessibleLabel: "Set loan amount to 10 thousand euros" },
    { value: "25000", label: "€25k", accessibleLabel: "Set loan amount to 25 thousand euros" },
    { value: "50000", label: "€50k", accessibleLabel: "Set loan amount to 50 thousand euros" },
    { value: "100000", label: "€100k", accessibleLabel: "Set loan amount to 100 thousand euros" },
  ],
  GBP: [
    { value: "5000", label: "£5k", accessibleLabel: "Set loan amount to 5 thousand pounds" },
    { value: "10000", label: "£10k", accessibleLabel: "Set loan amount to 10 thousand pounds" },
    { value: "25000", label: "£25k", accessibleLabel: "Set loan amount to 25 thousand pounds" },
    { value: "50000", label: "£50k", accessibleLabel: "Set loan amount to 50 thousand pounds" },
    { value: "100000", label: "£100k", accessibleLabel: "Set loan amount to 100 thousand pounds" },
  ],
} satisfies Record<CurrencyCode, readonly AmountPreset[]>;

export function formatIndianShort(value: number): string | null {
  if (!Number.isFinite(value) || value < 1_000) return null;
  const trim = (num: number) => num.toFixed(2).replace(/\.?0+$/, "");
  if (value >= 10_000_000) {
    return `₹${trim(value / 10_000_000)} crore`;
  }
  if (value >= 100_000) {
    return `₹${trim(value / 100_000)} lakh`;
  }
  return `₹${trim(value / 1_000)} thousand`;
}

export function formatLimitLabel(value: number, currency: CurrencyCode): string {
  if (currency === "INR") {
    return formatIndianShort(value) ?? formatCurrency(value, currency, 0);
  }
  return formatCurrency(value, currency, 0);
}

// Accepts plain numbers and Indian/Western comma grouping, rejecting scientific notation.
const NUMERIC_PATTERN = /^[+-]?(?:\d{1,3}(?:,\d{2,3})*|\d+)(?:\.\d+)?$/;

export function parseCurrency(value: string | null | undefined, fallback: CurrencyCode = "INR"): CurrencyCode {
  if (!value) return fallback;
  const upper = value.trim().toUpperCase();
  if (upper === "INR" || upper === "USD" || upper === "EUR" || upper === "GBP") {
    return upper;
  }
  return fallback;
}

export function parseTenureUnit(value: string | null | undefined, fallback: TenureUnit = "years"): TenureUnit {
  if (!value) return fallback;
  const lower = value.trim().toLowerCase();
  if (lower === "years" || lower === "year" || lower === "y") return "years";
  if (lower === "months" || lower === "month" || lower === "m") return "months";
  return fallback;
}

export function parseThemeMode(value: string | null | undefined, fallback: ThemeMode = "light"): ThemeMode {
  if (!value) return fallback;
  const lower = value.trim().toLowerCase();
  if (lower === "dark") return "dark";
  if (lower === "light") return "light";
  return fallback;
}

export function parseNumericInput(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed === "") return null;
  if (!NUMERIC_PATTERN.test(trimmed)) return null;
  const normalized = trimmed.replaceAll(",", "");
  const value = Number(normalized);
  return Number.isFinite(value) ? value : null;
}

export function getMaxTenure(unit: TenureUnit): number {
  switch (unit) {
    case "years":
      return LIMITS.maxTenureYears;
    case "months":
      return LIMITS.maxTenureMonths;
    default: {
      const _exhaustive: never = unit;
      return _exhaustive;
    }
  }
}

export function validateAmount(raw: string, currency: CurrencyCode): { value: number } | { error: string } {
  const trimmed = raw.trim();
  if (trimmed === "") {
    return { error: "Enter a loan amount." };
  }
  const value = parseNumericInput(trimmed);
  if (value === null) {
    return { error: "Enter a valid number for loan amount (digits and optional commas or decimals)." };
  }
  if (value <= 0) {
    return { error: "Loan amount must be greater than zero." };
  }
  if (value < LIMITS.minAmount) {
    return { error: `Loan amount must be at least ${formatCurrency(LIMITS.minAmount, currency, 0)}.` };
  }
  if (value > LIMITS.maxAmount) {
    return { error: `Loan amount cannot exceed ${formatLimitLabel(LIMITS.maxAmount, currency)}.` };
  }
  return { value };
}

export function validateRate(raw: string): { value: number } | { error: string } {
  const trimmed = raw.trim();
  if (trimmed === "") {
    return { error: "Enter a yearly interest rate (0% is allowed)." };
  }
  const value = parseNumericInput(trimmed);
  if (value === null) {
    return { error: "Enter a valid number for the yearly interest rate." };
  }
  if (value < LIMITS.minRate) {
    return { error: "Interest rate cannot be negative." };
  }
  if (value > LIMITS.maxRate) {
    return { error: `Interest rate cannot exceed ${LIMITS.maxRate}% per year.` };
  }
  return { value };
}

export function validateTenure(raw: string, unit: TenureUnit): { value: number } | { error: string } {
  const trimmed = raw.trim();
  const unitLabel = unit === "years" ? "years" : "months";
  const max = getMaxTenure(unit);
  if (trimmed === "") {
    return { error: `Enter how many ${unitLabel} you will repay.` };
  }
  const value = parseNumericInput(trimmed);
  if (value === null) {
    return { error: `Enter a whole number of ${unitLabel}.` };
  }
  if (!Number.isInteger(value)) {
    return { error: `Enter a whole number of ${unitLabel} (no decimals).` };
  }
  if (value < LIMITS.minTenure) {
    return { error: `Tenure must be at least ${LIMITS.minTenure} ${unit === "years" ? "year" : "month"}.` };
  }
  if (value > max) {
    return { error: `Tenure cannot exceed ${max} ${unitLabel}.` };
  }
  return { value };
}

export function validateLoanForm(input: LoanFormInput):
  | { kind: "empty" }
  | { kind: "error"; errors: FieldErrors }
  | { kind: "valid"; params: ValidatedLoanParams } {
  const allBlank =
    input.amount.trim() === "" &&
    input.rate.trim() === "" &&
    input.tenure.trim() === "";

  if (allBlank) {
    return { kind: "empty" };
  }

  const errors: FieldErrors = {};
  const amountCheck = validateAmount(input.amount, input.currency);
  const rateCheck = validateRate(input.rate);
  const tenureCheck = validateTenure(input.tenure, input.tenureUnit);

  if ("error" in amountCheck) errors.amount = amountCheck.error;
  if ("error" in rateCheck) errors.rate = rateCheck.error;
  if ("error" in tenureCheck) errors.tenure = tenureCheck.error;

  if (errors.amount || errors.rate || errors.tenure) {
    return { kind: "error", errors };
  }

  if ("value" in amountCheck && "value" in rateCheck && "value" in tenureCheck) {
    const months =
      input.tenureUnit === "years" ? tenureCheck.value * 12 : tenureCheck.value;
    return {
      kind: "valid",
      params: {
        principal: amountCheck.value,
        annualRate: rateCheck.value,
        tenureValue: tenureCheck.value,
        tenureUnit: input.tenureUnit,
        months,
        currency: input.currency,
      },
    };
  }

  return { kind: "empty" };
}

export function calculateEmi(params: Pick<ValidatedLoanParams, "principal" | "annualRate" | "months">): EmiResult {
  const { principal, annualRate, months } = params;

  let monthlyEmi: number;
  if (annualRate === 0) {
    monthlyEmi = principal / months;
  } else {
    const monthlyRate = annualRate / 12 / 100;
    // expm1/log1p keeps precision for very low interest rates and long tenures.
    const growth = Math.expm1(months * Math.log1p(monthlyRate));
    monthlyEmi = (principal * monthlyRate * (1 + growth)) / growth;
  }

  const totalPayment = monthlyEmi * months;
  const totalInterest = Math.max(0, totalPayment - principal);
  const principalShare = totalPayment > 0 ? (principal / totalPayment) * 100 : 100;
  const interestShare = Math.max(0, 100 - principalShare);

  return {
    principal,
    annualRate,
    months,
    monthlyEmi,
    totalPayment,
    totalInterest,
    principalShare,
    interestShare,
  };
}

export function evaluateLoanForm(input: LoanFormInput, loading = false): CalculationState {
  if (loading) {
    return { kind: "loading" };
  }
  const validation = validateLoanForm(input);
  switch (validation.kind) {
    case "empty":
      return { kind: "empty" };
    case "error":
      return { kind: "error", errors: validation.errors };
    case "valid":
      return {
        kind: "ready",
        params: validation.params,
        result: calculateEmi(validation.params),
      };
    default: {
      const _exhaustive: never = validation;
      return _exhaustive;
    }
  }
}

export function buildAmortizationSchedule(result: EmiResult): YearlyScheduleRow[] {
  const { principal, annualRate, months, monthlyEmi } = result;
  const monthlyRate = annualRate / 12 / 100;
  const rows: YearlyScheduleRow[] = [];

  let balance = principal;
  let monthIndex = 0;
  let year = 1;

  while (monthIndex < months) {
    const openingBalance = balance;
    let principalPaid = 0;
    let interestPaid = 0;
    let monthsCount = 0;

    for (let m = 0; m < 12 && monthIndex < months; m += 1) {
      monthIndex += 1;
      monthsCount += 1;
      const interest = annualRate === 0 ? 0 : balance * monthlyRate;
      const principalForMonth =
        monthIndex === months ? balance : Math.min(balance, monthlyEmi - interest);
      interestPaid += interest;
      principalPaid += principalForMonth;
      balance = Math.max(0, balance - principalForMonth);
    }

    rows.push({
      year,
      monthsCount,
      openingBalance,
      principalPaid,
      interestPaid,
      totalPaid: principalPaid + interestPaid,
      closingBalance: monthIndex === months ? 0 : balance,
    });
    year += 1;
  }

  return rows;
}

export function convertTenureValue(
  rawTenure: string,
  from: TenureUnit,
  to: TenureUnit
): { value: string; note: string | null } {
  if (from === to) {
    return { value: rawTenure, note: null };
  }
  const parsed = parseNumericInput(rawTenure);
  if (parsed === null || !Number.isInteger(parsed) || parsed < 1) {
    return { value: rawTenure, note: null };
  }
  if (from === "years" && to === "months") {
    const months = Math.min(LIMITS.maxTenureMonths, parsed * 12);
    return { value: String(months), note: null };
  }
  const exactYears = parsed / 12;
  const roundedYears = Math.min(LIMITS.maxTenureYears, Math.max(1, Math.round(exactYears)));
  if (Number.isInteger(exactYears)) {
    return { value: String(roundedYears), note: null };
  }
  return {
    value: String(roundedYears),
    note: `Converted ${parsed} months to ${roundedYears} ${roundedYears === 1 ? "year" : "years"} (nearest whole year).`,
  };
}

export function formatCurrency(value: number, currency: CurrencyCode, fractionDigits = 2): string {
  const safeValue = Object.is(value, -0) || Math.abs(value) < 0.005 ? 0 : value;
  const config = CURRENCY_CONFIG[currency];
  return new Intl.NumberFormat(config.locale, {
    style: "currency",
    currency: config.code,
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(safeValue);
}

export function formatPercent(value: number, fractionDigits = 1): string {
  const safeValue = Object.is(value, -0) ? 0 : value;
  return `${safeValue.toFixed(fractionDigits)}%`;
}

export function formatTenureSummary(months: number): string {
  const years = Math.floor(months / 12);
  const rem = months % 12;
  const parts: string[] = [];
  if (years > 0) parts.push(`${years} ${years === 1 ? "year" : "years"}`);
  if (rem > 0) parts.push(`${rem} ${rem === 1 ? "month" : "months"}`);
  return `${months} ${months === 1 ? "month" : "months"}${years > 0 ? ` (${parts.join(" ")})` : ""}`;
}

export function getSampleForm(currency: CurrencyCode): LoanFormInput {
  return {
    amount: CURRENCY_CONFIG[currency].sampleAmount,
    rate: "8.5",
    tenure: "5",
    tenureUnit: "years",
    currency,
  };
}
