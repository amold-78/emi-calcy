import { describe, expect, it } from "vitest";
import {
  buildAmortizationSchedule,
  calculateEmi,
  convertTenureValue,
  evaluateLoanForm,
  formatCurrency,
  formatIndianShort,
  formatLimitLabel,
  parseCurrency,
  parseNumericInput,
  parseTenureUnit,
  parseThemeMode,
  validateLoanForm,
} from "./emi";

describe("parseNumericInput", () => {
  it("accepts plain numbers, decimals, and grouped commas", () => {
    expect(parseNumericInput("500000")).toBe(500000);
    expect(parseNumericInput("5,00,000")).toBe(500000);
    expect(parseNumericInput("500,000.75")).toBe(500000.75);
    expect(parseNumericInput(" 8.25 ")).toBe(8.25);
    expect(parseNumericInput("0")).toBe(0);
  });

  it("rejects empty, malformed, and scientific-notation strings", () => {
    expect(parseNumericInput("")).toBeNull();
    expect(parseNumericInput("   ")).toBeNull();
    expect(parseNumericInput("abc")).toBeNull();
    expect(parseNumericInput("1e5")).toBeNull();
    expect(parseNumericInput("12,,34")).toBeNull();
    expect(parseNumericInput("10.2.3")).toBeNull();
    expect(parseNumericInput("NaN")).toBeNull();
    expect(parseNumericInput("Infinity")).toBeNull();
  });
});

describe("attribute parsers", () => {
  it("normalizes valid values and falls back on unknown input", () => {
    expect(parseCurrency("usd")).toBe("USD");
    expect(parseCurrency("XYZ", "EUR")).toBe("EUR");
    expect(parseTenureUnit("month")).toBe("months");
    expect(parseTenureUnit("Y")).toBe("years");
    expect(parseTenureUnit("weeks")).toBe("years");
    expect(parseThemeMode("DARK")).toBe("dark");
    expect(parseThemeMode("sepia")).toBe("light");
  });
});

describe("validateLoanForm", () => {
  it("returns empty when all inputs are blank", () => {
    expect(
      validateLoanForm({
        amount: "",
        rate: "   ",
        tenure: "",
        tenureUnit: "years",
        currency: "INR",
      })
    ).toEqual({ kind: "empty" });
  });

  it("reports specific field errors for missing and invalid entries", () => {
    const result = validateLoanForm({
      amount: "-500",
      rate: "120",
      tenure: "2.5",
      tenureUnit: "years",
      currency: "USD",
    });
    expect(result.kind).toBe("error");
    if (result.kind === "error") {
      expect(result.errors.amount).toMatch(/greater than zero/i);
      expect(result.errors.rate).toMatch(/100%/i);
      expect(result.errors.tenure).toMatch(/whole number/i);
    }
  });

  it("allows 0% annual interest and converts years to months", () => {
    const result = validateLoanForm({
      amount: "12000",
      rate: "0",
      tenure: "2",
      tenureUnit: "years",
      currency: "USD",
    });
    expect(result.kind).toBe("valid");
    if (result.kind === "valid") {
      expect(result.params.months).toBe(24);
      expect(result.params.annualRate).toBe(0);
    }
  });
});

describe("calculateEmi", () => {
  it("matches the standard reducing-balance EMI formula", () => {
    const result = calculateEmi({
      principal: 500_000,
      annualRate: 8.5,
      months: 60,
    });
    expect(result.monthlyEmi).toBeCloseTo(10_258.27, 2);
    expect(result.totalPayment).toBeCloseTo(615_495.94, 2);
    expect(result.totalInterest).toBeCloseTo(115_495.94, 2);
    expect(result.principalShare + result.interestShare).toBeCloseTo(100, 6);
  });

  it("divides principal evenly at 0% interest", () => {
    const result = calculateEmi({
      principal: 120_000,
      annualRate: 0,
      months: 12,
    });
    expect(result.monthlyEmi).toBe(10_000);
    expect(result.totalInterest).toBe(0);
    expect(result.totalPayment).toBe(120_000);
    expect(result.principalShare).toBe(100);
    expect(result.interestShare).toBe(0);
  });

  it("stays accurate for very small interest rates", () => {
    const result = calculateEmi({
      principal: 100_000,
      annualRate: 0.01,
      months: 12,
    });
    expect(Number.isFinite(result.monthlyEmi)).toBe(true);
    expect(result.totalInterest).toBeGreaterThan(0);
    expect(result.totalInterest).toBeLessThan(10);
  });
});

describe("buildAmortizationSchedule", () => {
  it("repays the exact principal and closes at zero balance", () => {
    const result = calculateEmi({
      principal: 250_000,
      annualRate: 9.25,
      months: 30,
    });
    const rows = buildAmortizationSchedule(result);
    expect(rows).toHaveLength(3);
    expect(rows[0]?.monthsCount).toBe(12);
    expect(rows[1]?.monthsCount).toBe(12);
    expect(rows[2]?.monthsCount).toBe(6);

    const totalPrincipal = rows.reduce((sum, r) => sum + r.principalPaid, 0);
    const totalInterest = rows.reduce((sum, r) => sum + r.interestPaid, 0);
    expect(totalPrincipal).toBeCloseTo(result.principal, 2);
    expect(totalInterest).toBeCloseTo(result.totalInterest, 2);
    expect(rows[rows.length - 1]?.closingBalance).toBe(0);
  });
});

describe("convertTenureValue and helpers", () => {
  it("converts years to months and flags rounded months-to-years conversions", () => {
    expect(convertTenureValue("5", "years", "months")).toEqual({
      value: "60",
      note: null,
    });
    expect(convertTenureValue("36", "months", "years")).toEqual({
      value: "3",
      note: null,
    });
    const rounded = convertTenureValue("18", "months", "years");
    expect(rounded.value).toBe("2");
    expect(rounded.note).toMatch(/18 months to 2 years/i);
  });

  it("handles loading state and currency formatting", () => {
    expect(
      evaluateLoanForm(
        { amount: "500000", rate: "8.5", tenure: "5", tenureUnit: "years", currency: "INR" },
        true
      )
    ).toEqual({ kind: "loading" });

    expect(formatCurrency(-0, "USD", 2)).toBe("$0.00");
    expect(formatCurrency(500000, "INR", 0)).toContain("5,00,000");
    expect(formatIndianShort(500)).toBeNull();
    expect(formatIndianShort(50_000)).toBe("₹50 thousand");
    expect(formatIndianShort(500_000)).toBe("₹5 lakh");
    expect(formatIndianShort(1_250_000)).toBe("₹12.5 lakh");
    expect(formatIndianShort(10_000_000)).toBe("₹1 crore");
    expect(formatLimitLabel(1_000_000_000, "INR")).toBe("₹100 crore");
  });
});
