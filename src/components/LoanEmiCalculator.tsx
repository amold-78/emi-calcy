import {
  type FormEvent,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  AMOUNT_PRESETS,
  type CalculationState,
  CURRENCY_CONFIG,
  CURRENCY_LIST,
  type CurrencyCode,
  LIMITS,
  type LoanFormInput,
  type TenureUnit,
  type ThemeMode,
  buildAmortizationSchedule,
  convertTenureValue,
  evaluateLoanForm,
  formatCurrency,
  formatIndianShort,
  formatLimitLabel,
  formatPercent,
  formatTenureSummary,
  getMaxTenure,
  getSampleForm,
  parseCurrency,
  parseNumericInput,
  validateAmount,
  validateRate,
  validateTenure,
} from "../lib/emi";
import { ChevronIcon, MoonIcon, SunIcon, WarningIcon } from "./Icons";

export interface EmiChangeDetail {
  state: CalculationState;
  inputs: LoanFormInput;
  theme: ThemeMode;
}

export interface LoanEmiCalculatorProps {
  amount?: string;
  rate?: string;
  tenure?: string;
  tenureUnit?: TenureUnit;
  currency?: CurrencyCode;
  theme?: ThemeMode;
  loading?: boolean;
  onStateChange?: (detail: EmiChangeDetail) => void;
  onThemeChange?: (theme: ThemeMode) => void;
}

interface TouchedFields {
  amount: boolean;
  rate: boolean;
  tenure: boolean;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function LoanEmiCalculator({
  amount = "",
  rate = "",
  tenure = "",
  tenureUnit = "years",
  currency = "INR",
  theme = "light",
  loading = false,
  onStateChange,
  onThemeChange,
}: LoanEmiCalculatorProps) {
  const baseId = useId();
  const amountId = `${baseId}-amount`;
  const amountErrId = `${baseId}-amount-error`;
  const rateId = `${baseId}-rate`;
  const rateErrId = `${baseId}-rate-error`;
  const tenureId = `${baseId}-tenure`;
  const tenureErrId = `${baseId}-tenure-error`;
  const currencyId = `${baseId}-currency`;
  const scheduleId = `${baseId}-schedule`;

  const amountRef = useRef<HTMLInputElement>(null);
  const rateRef = useRef<HTMLInputElement>(null);
  const tenureRef = useRef<HTMLInputElement>(null);
  const lastEmittedRef = useRef<string>("");

  const [form, setForm] = useState<LoanFormInput>({
    amount,
    rate,
    tenure,
    tenureUnit,
    currency,
  });
  const [activeTheme, setActiveTheme] = useState<ThemeMode>(theme);
  const [touched, setTouched] = useState<TouchedFields>({
    amount: false,
    rate: false,
    tenure: false,
  });
  const [submitted, setSubmitted] = useState(false);
  const [tenureNote, setTenureNote] = useState<string | null>(null);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [liveMessage, setLiveMessage] = useState("");

  useEffect(() => {
    setForm((prev) => ({ ...prev, amount }));
  }, [amount]);

  useEffect(() => {
    setForm((prev) => ({ ...prev, rate }));
  }, [rate]);

  useEffect(() => {
    setForm((prev) => ({ ...prev, tenure }));
  }, [tenure]);

  useEffect(() => {
    setForm((prev) => ({ ...prev, tenureUnit }));
  }, [tenureUnit]);

  useEffect(() => {
    setForm((prev) => ({ ...prev, currency }));
  }, [currency]);

  useEffect(() => {
    setActiveTheme(theme);
  }, [theme]);

  const calcState = useMemo(
    () => evaluateLoanForm(form, loading),
    [form, loading]
  );

  const scheduleRows = useMemo(() => {
    if (calcState.kind !== "ready" || !scheduleOpen) return [];
    return buildAmortizationSchedule(calcState.result);
  }, [calcState, scheduleOpen]);

  useEffect(() => {
    if (!onStateChange) return;
    const signature = JSON.stringify({
      form,
      theme: activeTheme,
      loading,
      kind: calcState.kind,
      emi: calcState.kind === "ready" ? calcState.result.monthlyEmi.toFixed(2) : null,
    });
    if (signature === lastEmittedRef.current) return;
    lastEmittedRef.current = signature;
    onStateChange({ state: calcState, inputs: form, theme: activeTheme });
  }, [activeTheme, calcState, form, loading, onStateChange]);

  const currencyCfg = CURRENCY_CONFIG[form.currency];
  const amountPresets = AMOUNT_PRESETS[form.currency];
  const maxTenure = getMaxTenure(form.tenureUnit);
  const tenureUnitLabel = form.tenureUnit === "years" ? "years" : "months";

  const showFieldError = {
    amount:
      calcState.kind === "error" && (touched.amount || submitted)
        ? calcState.errors.amount
        : undefined,
    rate:
      calcState.kind === "error" && (touched.rate || submitted)
        ? calcState.errors.rate
        : undefined,
    tenure:
      calcState.kind === "error" && (touched.tenure || submitted)
        ? calcState.errors.tenure
        : undefined,
  };

  const parsedAmount = parseNumericInput(form.amount);
  const amountInWords =
    form.currency === "INR" && parsedAmount !== null && parsedAmount <= LIMITS.maxAmount
      ? formatIndianShort(parsedAmount)
      : null;
  const amountSliderValue =
    parsedAmount !== null
      ? clamp(parsedAmount, currencyCfg.sliderMin, currencyCfg.sliderMax)
      : currencyCfg.sliderMin;

  const parsedRate = parseNumericInput(form.rate);
  const rateSliderValue = parsedRate !== null ? clamp(parsedRate, 0, 30) : 0;

  const parsedTenure = parseNumericInput(form.tenure);
  const tenureSliderMax = form.tenureUnit === "years" ? 40 : 360;
  const tenureSliderValue =
    parsedTenure !== null ? clamp(Math.round(parsedTenure), 1, tenureSliderMax) : 1;

  function updateField<K extends keyof LoanFormInput>(
    key: K,
    value: LoanFormInput[K]
  ) {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (key === "tenure") {
      setTenureNote(null);
    }
  }

  function handleUnitChange(nextUnit: TenureUnit) {
    if (nextUnit === form.tenureUnit) return;
    const converted = convertTenureValue(form.tenure, form.tenureUnit, nextUnit);
    setForm((prev) => ({
      ...prev,
      tenureUnit: nextUnit,
      tenure: converted.value,
    }));
    setTenureNote(converted.note);
    setLiveMessage(
      converted.note ?? `Tenure unit set to ${nextUnit}.`
    );
  }

  function handleThemeToggle() {
    const next: ThemeMode = activeTheme === "light" ? "dark" : "light";
    setActiveTheme(next);
    onThemeChange?.(next);
    setLiveMessage(`Switched to ${next} theme.`);
  }

  function handleLoadSample() {
    const sample = getSampleForm(form.currency);
    setForm(sample);
    setTouched({ amount: false, rate: false, tenure: false });
    setSubmitted(false);
    setTenureNote(null);
    const preview = evaluateLoanForm(sample, false);
    if (preview.kind === "ready") {
      setLiveMessage(
        `Sample loan loaded. Monthly EMI is ${formatCurrency(preview.result.monthlyEmi, form.currency)}.`
      );
    }
  }

  function handleClear() {
    setForm((prev) => ({
      ...prev,
      amount: "",
      rate: "",
      tenure: "",
    }));
    setTouched({ amount: false, rate: false, tenure: false });
    setSubmitted(false);
    setTenureNote(null);
    setScheduleOpen(false);
    setLiveMessage("Inputs cleared.");
    amountRef.current?.focus();
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    setSubmitted(true);
    setTouched({ amount: true, rate: true, tenure: true });

    const amountCheck = validateAmount(form.amount, form.currency);
    const rateCheck = validateRate(form.rate);
    const tenureCheck = validateTenure(form.tenure, form.tenureUnit);

    if ("error" in amountCheck) {
      setLiveMessage(`Fix loan amount: ${amountCheck.error}`);
      amountRef.current?.focus();
      return;
    }
    if ("error" in rateCheck) {
      setLiveMessage(`Fix interest rate: ${rateCheck.error}`);
      rateRef.current?.focus();
      return;
    }
    if ("error" in tenureCheck) {
      setLiveMessage(`Fix tenure: ${tenureCheck.error}`);
      tenureRef.current?.focus();
      return;
    }

    const updated = evaluateLoanForm(form, false);
    if (updated.kind === "ready") {
      setLiveMessage(
        `Monthly EMI is ${formatCurrency(updated.result.monthlyEmi, form.currency)}. Total interest is ${formatCurrency(updated.result.totalInterest, form.currency)}.`
      );
    }
  }

  const visibleErrorCount = Object.values(showFieldError).filter(Boolean).length;

  return (
    <section
      className="calc-frame"
      data-theme={activeTheme}
      aria-label="Loan EMI calculator"
      aria-busy={loading ? "true" : undefined}
    >
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {liveMessage}
      </div>

      <header className="calc-header">
        <div className="calc-title-group">
          <h2 className="calc-title">Loan EMI calculator</h2>
          <p className="calc-subtitle">
            Check your monthly payment and total interest
          </p>
        </div>

        <div className="calc-toolbar">
          <label htmlFor={currencyId} className="currency-label">
            Currency
          </label>
          <select
            id={currencyId}
            className="currency-select"
            value={form.currency}
            disabled={loading}
            onChange={(event) => {
              const next = parseCurrency(event.target.value, form.currency);
              updateField("currency", next);
              setLiveMessage(`Currency changed to ${next}.`);
            }}
          >
            {CURRENCY_LIST.map((item) => (
              <option key={item.code} value={item.code}>
                {item.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            className="theme-toggle"
            onClick={handleThemeToggle}
            aria-pressed={activeTheme === "dark"}
            aria-label={
              activeTheme === "dark"
                ? "Switch to light theme"
                : "Switch to dark theme"
            }
          >
            {activeTheme === "dark" ? <SunIcon /> : <MoonIcon />}
            <span>{activeTheme === "dark" ? "Light" : "Dark"}</span>
          </button>
        </div>
      </header>

      <div className="calc-body">
        <form
          className="inputs-panel"
          noValidate
          onSubmit={handleSubmit}
          aria-describedby={visibleErrorCount > 0 ? `${baseId}-summary` : undefined}
        >
          {visibleErrorCount > 0 && (
            <div id={`${baseId}-summary`} className="error-summary" role="alert">
              <WarningIcon className="error-icon" />
              <span>
                {visibleErrorCount === 1
                  ? "Fix 1 highlighted field to calculate your EMI."
                  : `Fix ${visibleErrorCount} highlighted fields to calculate your EMI.`}
              </span>
            </div>
          )}

          <div className="form-grid">
            <div className="field field-amount">
              <div className="field-head">
                <label htmlFor={amountId} className="field-label">
                  Loan amount
                </label>
                <span className="field-hint">
                  {currencyCfg.symbol}1 to {formatLimitLabel(LIMITS.maxAmount, form.currency)}
                </span>
              </div>
              <div className="input-wrap">
                <span className="input-affix input-affix-prefix" aria-hidden="true">
                  {currencyCfg.symbol}
                </span>
                <input
                  ref={amountRef}
                  id={amountId}
                  name="amount"
                  type="text"
                  inputMode="decimal"
                  className="text-input has-prefix"
                  placeholder={`e.g. ${currencyCfg.sampleAmount}`}
                  value={form.amount}
                  disabled={loading}
                  aria-invalid={showFieldError.amount ? "true" : undefined}
                  aria-describedby={showFieldError.amount ? amountErrId : undefined}
                  onChange={(event) => {
                    updateField("amount", event.target.value);
                    setTouched((prev) => ({ ...prev, amount: true }));
                  }}
                  onBlur={() => setTouched((prev) => ({ ...prev, amount: true }))}
                />
              </div>
              {amountInWords && !showFieldError.amount && (
                <p className="amount-words">{amountInWords}</p>
              )}
              <div className="preset-row" role="group" aria-label="Quick pick loan amount">
                {amountPresets.map((preset) => {
                  const isActive = parsedAmount === Number(preset.value);
                  return (
                    <button
                      key={preset.value}
                      type="button"
                      className={isActive ? "preset-btn is-active" : "preset-btn"}
                      aria-label={preset.accessibleLabel}
                      aria-pressed={isActive}
                      disabled={loading}
                      onClick={() => {
                        updateField("amount", preset.value);
                        setTouched((prev) => ({ ...prev, amount: true }));
                      }}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
              <div className="slider-wrap">
                <input
                  type="range"
                  className="range-input"
                  aria-label="Adjust loan amount"
                  min={currencyCfg.sliderMin}
                  max={currencyCfg.sliderMax}
                  step={currencyCfg.sliderStep}
                  value={amountSliderValue}
                  disabled={loading}
                  onChange={(event) => {
                    updateField("amount", event.target.value);
                    setTouched((prev) => ({ ...prev, amount: true }));
                  }}
                />
              </div>
              <div className="range-scale" aria-hidden="true">
                <span>{formatLimitLabel(currencyCfg.sliderMin, form.currency)}</span>
                <span>{formatLimitLabel(currencyCfg.sliderMax, form.currency)}</span>
              </div>
              {showFieldError.amount && (
                <p id={amountErrId} className="field-error" role="alert">
                  <WarningIcon className="error-icon" />
                  <span>{showFieldError.amount}</span>
                </p>
              )}
            </div>

            <div className="field">
              <div className="field-head">
                <label htmlFor={rateId} className="field-label">
                  Interest rate per year
                </label>
                <span className="field-hint">0% to 100%</span>
              </div>
              <div className="input-wrap">
                <input
                  ref={rateRef}
                  id={rateId}
                  name="rate"
                  type="text"
                  inputMode="decimal"
                  className="text-input has-suffix"
                  placeholder="e.g. 8.5"
                  value={form.rate}
                  disabled={loading}
                  aria-invalid={showFieldError.rate ? "true" : undefined}
                  aria-describedby={showFieldError.rate ? rateErrId : undefined}
                  onChange={(event) => {
                    updateField("rate", event.target.value);
                    setTouched((prev) => ({ ...prev, rate: true }));
                  }}
                  onBlur={() => setTouched((prev) => ({ ...prev, rate: true }))}
                />
                <span className="input-affix input-affix-suffix" aria-hidden="true">
                  %
                </span>
              </div>
              <div className="slider-wrap">
                <input
                  type="range"
                  className="range-input"
                  aria-label="Adjust annual interest rate"
                  min={0}
                  max={30}
                  step={0.1}
                  value={rateSliderValue}
                  disabled={loading}
                  onChange={(event) => {
                    updateField("rate", event.target.value);
                    setTouched((prev) => ({ ...prev, rate: true }));
                  }}
                />
              </div>
              <div className="range-scale" aria-hidden="true">
                <span>0%</span>
                <span>30%</span>
              </div>
              {showFieldError.rate && (
                <p id={rateErrId} className="field-error" role="alert">
                  <WarningIcon className="error-icon" />
                  <span>{showFieldError.rate}</span>
                </p>
              )}
            </div>

            <div className="field">
              <div className="field-head">
                <label htmlFor={tenureId} className="field-label">
                  Repayment period
                </label>
                <span className="field-hint">
                  1 to {maxTenure} {tenureUnitLabel}
                </span>
              </div>
              <div className="tenure-controls">
                <input
                  ref={tenureRef}
                  id={tenureId}
                  name="tenure"
                  type="text"
                  inputMode="numeric"
                  className="text-input"
                  placeholder={form.tenureUnit === "years" ? "e.g. 5" : "e.g. 60"}
                  value={form.tenure}
                  disabled={loading}
                  aria-invalid={showFieldError.tenure ? "true" : undefined}
                  aria-describedby={showFieldError.tenure ? tenureErrId : undefined}
                  onChange={(event) => {
                    updateField("tenure", event.target.value);
                    setTouched((prev) => ({ ...prev, tenure: true }));
                  }}
                  onBlur={() => setTouched((prev) => ({ ...prev, tenure: true }))}
                />
                <fieldset className="unit-fieldset">
                  <legend className="sr-only">Tenure unit</legend>
                  <div className="unit-toggle">
                    <label className="unit-option">
                      <input
                        type="radio"
                        name={`${baseId}-unit`}
                        value="years"
                        checked={form.tenureUnit === "years"}
                        disabled={loading}
                        onChange={() => handleUnitChange("years")}
                      />
                      Years
                    </label>
                    <label className="unit-option">
                      <input
                        type="radio"
                        name={`${baseId}-unit`}
                        value="months"
                        checked={form.tenureUnit === "months"}
                        disabled={loading}
                        onChange={() => handleUnitChange("months")}
                      />
                      Months
                    </label>
                  </div>
                </fieldset>
              </div>
              <div className="slider-wrap">
                <input
                  type="range"
                  className="range-input"
                  aria-label={`Adjust loan tenure in ${tenureUnitLabel}`}
                  min={1}
                  max={tenureSliderMax}
                  step={1}
                  value={tenureSliderValue}
                  disabled={loading}
                  onChange={(event) => {
                    updateField("tenure", event.target.value);
                    setTouched((prev) => ({ ...prev, tenure: true }));
                  }}
                />
              </div>
              <div className="range-scale" aria-hidden="true">
                <span>1 {form.tenureUnit === "years" ? "yr" : "mo"}</span>
                <span>
                  {tenureSliderMax} {form.tenureUnit === "years" ? "yrs" : "mos"}
                </span>
              </div>
              {tenureNote && !showFieldError.tenure && (
                <p className="field-note">{tenureNote}</p>
              )}
              {showFieldError.tenure && (
                <p id={tenureErrId} className="field-error" role="alert">
                  <WarningIcon className="error-icon" />
                  <span>{showFieldError.tenure}</span>
                </p>
              )}
            </div>
          </div>

          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={loading}>
              Calculate EMI
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={loading}
              onClick={handleClear}
            >
              Clear inputs
            </button>
          </div>
        </form>

        <aside className="outputs-panel" aria-label="Repayment summary">
          {renderOutput(calcState, form.currency, handleLoadSample)}
        </aside>
      </div>

      {calcState.kind === "ready" && (
        <div className="schedule-section">
          <button
            type="button"
            className="schedule-toggle"
            aria-expanded={scheduleOpen}
            aria-controls={scheduleId}
            onClick={() => setScheduleOpen((open) => !open)}
          >
            <span>Year-by-year repayment table</span>
            <span className="schedule-meta">
              <span>
                {Math.ceil(calcState.result.months / 12)}{" "}
                {Math.ceil(calcState.result.months / 12) === 1 ? "year" : "years"}
              </span>
              <ChevronIcon
                className={scheduleOpen ? "chevron is-open" : "chevron"}
              />
            </span>
          </button>

          {scheduleOpen && (
            <div id={scheduleId} className="schedule-scroll">
              <table className="schedule-table">
                <caption className="sr-only">
                  Year-by-year loan repaid, interest paid, total paid, and balance left
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Year</th>
                    <th scope="col">Loan repaid</th>
                    <th scope="col">Interest paid</th>
                    <th scope="col">Total paid</th>
                    <th scope="col">Balance left</th>
                  </tr>
                </thead>
                <tbody>
                  {scheduleRows.map((row) => (
                    <tr key={row.year}>
                      <td>
                        Year {row.year}
                        {row.monthsCount < 12 ? ` (${row.monthsCount} mo)` : ""}
                      </td>
                      <td>{formatCurrency(row.principalPaid, form.currency)}</td>
                      <td>{formatCurrency(row.interestPaid, form.currency)}</td>
                      <td>{formatCurrency(row.totalPaid, form.currency)}</td>
                      <td>{formatCurrency(row.closingBalance, form.currency)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

function renderOutput(
  state: CalculationState,
  currency: CurrencyCode,
  onLoadSample: () => void
) {
  switch (state.kind) {
    case "loading":
      return (
        <div className="state-panel" role="status" aria-live="polite">
          <div className="ledger-rule-double" style={{ width: "100%" }} aria-hidden="true" />
          <h3 className="state-heading">Updating loan figures</h3>
          <p className="state-copy">
            Waiting for updated loan terms before calculating your monthly EMI.
          </p>
          <div className="loading-bars" aria-hidden="true">
            <div className="loading-bar is-wide" />
            <div className="loading-bar is-mid" />
            <div className="loading-bar is-short" />
          </div>
        </div>
      );

    case "empty":
      return (
        <div className="state-panel">
          <div className="ledger-rule-double" style={{ width: "100%" }} aria-hidden="true" />
          <h3 className="state-heading">No loan figures yet</h3>
          <p className="state-copy">
            Enter your loan amount, yearly interest rate, and repayment period to see your monthly EMI and total interest.
          </p>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onLoadSample}
          >
            Load sample loan
          </button>
        </div>
      );

    case "error": {
      const errorEntries = Object.entries(state.errors).filter(
        (entry): entry is [string, string] => Boolean(entry[1])
      );
      return (
        <div className="state-panel is-error" role="status">
          <div className="ledger-rule-double" style={{ width: "100%" }} aria-hidden="true" />
          <h3 className="state-heading">
            <WarningIcon className="error-icon" />
            <span>Cannot calculate yet</span>
          </h3>
          <p className="state-copy">
            Update the fields below before the monthly EMI can be calculated:
          </p>
          <ul className="error-list">
            {errorEntries.map(([field, message]) => (
              <li key={field}>{message}</li>
            ))}
          </ul>
        </div>
      );
    }

    case "ready": {
      const { result } = state;
      const totalShort =
        currency === "INR" ? formatIndianShort(result.totalPayment) : null;
      return (
        <div>
          <div className="ledger-rule-double" aria-hidden="true" />
          <p className="output-heading">Monthly EMI</p>
          <output className="emi-figure">
            {formatCurrency(result.monthlyEmi, currency)}
          </output>
          <p className="emi-caption">
            For {formatTenureSummary(result.months)} at {result.annualRate}% per year
            {totalShort ? `, about ${totalShort} in total` : ""}
          </p>

          <dl className="breakdown-list">
            <div className="breakdown-row">
              <dt>Loan amount</dt>
              <dd>{formatCurrency(result.principal, currency)}</dd>
            </div>
            <div className="breakdown-row is-interest">
              <dt>Total interest</dt>
              <dd>{formatCurrency(result.totalInterest, currency)}</dd>
            </div>
            <div className="breakdown-row is-total">
              <dt>Total you pay</dt>
              <dd>{formatCurrency(result.totalPayment, currency)}</dd>
            </div>
          </dl>

          <div className="share-block">
            <p className="share-title">Where your money goes</p>
            <div
              className="share-bar"
              role="img"
              aria-label={`Loan amount ${formatPercent(result.principalShare)}, interest ${formatPercent(result.interestShare)}`}
            >
              {result.principalShare > 0 && (
                <div
                  className="share-segment is-principal"
                  style={{ width: `${result.principalShare}%` }}
                />
              )}
              {result.interestShare > 0 && (
                <div
                  className="share-segment is-interest"
                  style={{ width: `${result.interestShare}%` }}
                />
              )}
            </div>
            <div className="share-legend">
              <span className="legend-item">
                <span className="legend-swatch is-principal" aria-hidden="true" />
                <span>Loan amount {formatPercent(result.principalShare)}</span>
              </span>
              <span className="legend-item">
                <span className="legend-swatch is-interest" aria-hidden="true" />
                <span>Interest {formatPercent(result.interestShare)}</span>
              </span>
            </div>
          </div>
        </div>
      );
    }

    default: {
      const _exhaustive: never = state;
      return _exhaustive;
    }
  }
}
