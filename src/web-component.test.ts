// @vitest-environment jsdom
import { act } from "react";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import {
  LOAN_EMI_TAG_NAME,
  LoanEmiCalculatorElement,
  registerLoanEmiCalculator,
} from "./web-component";
import type { EmiChangeDetail } from "./components/LoanEmiCalculator";

async function flushUi(): Promise<void> {
  await act(async () => {
    await Promise.resolve();
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

function setInputValue(input: HTMLInputElement, value: string): void {
  const descriptor = Object.getOwnPropertyDescriptor(
    window.HTMLInputElement.prototype,
    "value"
  );
  descriptor?.set?.call(input, value);
  input.dispatchEvent(new Event("input", { bubbles: true }));
}

function setSelectValue(select: HTMLSelectElement, value: string): void {
  const descriptor = Object.getOwnPropertyDescriptor(
    window.HTMLSelectElement.prototype,
    "value"
  );
  descriptor?.set?.call(select, value);
  select.dispatchEvent(new Event("change", { bubbles: true }));
}

function createCalculator(): LoanEmiCalculatorElement {
  const el = document.createElement(LOAN_EMI_TAG_NAME);
  if (!(el instanceof LoanEmiCalculatorElement)) {
    throw new Error("Expected LoanEmiCalculatorElement instance.");
  }
  return el;
}

function queryInput(root: ShadowRoot | null, selector: string): HTMLInputElement {
  const el = root?.querySelector(selector);
  if (!(el instanceof HTMLInputElement)) {
    throw new Error(`Expected input matching ${selector}.`);
  }
  return el;
}

function queryButton(root: ShadowRoot | null, selector: string): HTMLButtonElement {
  const el = root?.querySelector(selector);
  if (!(el instanceof HTMLButtonElement)) {
    throw new Error(`Expected button matching ${selector}.`);
  }
  return el;
}

function querySelect(root: ShadowRoot | null, selector: string): HTMLSelectElement {
  const el = root?.querySelector(selector);
  if (!(el instanceof HTMLSelectElement)) {
    throw new Error(`Expected select matching ${selector}.`);
  }
  return el;
}

async function mountCalculator(el: LoanEmiCalculatorElement): Promise<void> {
  await act(async () => {
    document.body.appendChild(el);
  });
  await flushUi();
}

beforeAll(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  registerLoanEmiCalculator();
});

afterEach(async () => {
  await act(async () => {
    document.body.innerHTML = "";
  });
});

describe("<loan-emi-calculator> web component", () => {
  it("registers the custom element, starts empty, loads sample, and clears back to empty", async () => {
    const el = createCalculator();
    await mountCalculator(el);

    expect(customElements.get(LOAN_EMI_TAG_NAME)).toBe(LoanEmiCalculatorElement);
    expect(el.shadowRoot).not.toBeNull();
    expect(el.shadowRoot?.textContent).toContain("No loan figures yet");

    const loadBtn = queryButton(el.shadowRoot, "aside button.btn-secondary");
    await act(async () => {
      loadBtn.click();
    });
    await flushUi();
    expect(el.shadowRoot?.querySelector("output.emi-figure")?.textContent).toContain("10,258.27");

    const clearBtn = queryButton(el.shadowRoot, "form button.btn-secondary");
    await act(async () => {
      clearBtn.click();
    });
    await flushUi();
    expect(el.shadowRoot?.textContent).toContain("No loan figures yet");
  });

  it("calculates EMI, switches currency, converts tenure units, and emits emi-change", async () => {
    const events: EmiChangeDetail[] = [];
    const el = createCalculator();
    el.addEventListener("emi-change", (event) => {
      if (event instanceof CustomEvent) {
        events.push(event.detail);
      }
    });
    el.setAttribute("amount", "500000");
    el.setAttribute("rate", "8.5");
    el.setAttribute("tenure", "5");
    el.setAttribute("tenure-unit", "years");
    el.setAttribute("currency", "INR");
    await mountCalculator(el);

    expect(el.shadowRoot?.querySelector("output.emi-figure")?.textContent).toContain("10,258.27");
    expect(el.shadowRoot?.textContent).toContain("1,15,495.94");
    expect(el.shadowRoot?.textContent).toContain("₹5 lakh");
    expect(el.shadowRoot?.textContent).toContain("about ₹6.15 lakh in total");
    expect(el.shadowRoot?.textContent).not.toContain("Formula:");

    const tenLakhBtn = queryButton(el.shadowRoot, 'button[aria-label="Set loan amount to 10 lakh rupees"]');
    await act(async () => {
      tenLakhBtn.click();
    });
    await flushUi();
    expect(tenLakhBtn.getAttribute("aria-pressed")).toBe("true");
    expect(el.shadowRoot?.textContent).toContain("₹10 lakh");

    const fiveLakhBtn = queryButton(el.shadowRoot, 'button[aria-label="Set loan amount to 5 lakh rupees"]');
    await act(async () => {
      fiveLakhBtn.click();
    });
    await flushUi();

    const latest = events[events.length - 1];
    expect(latest?.state.kind).toBe("ready");
    if (latest?.state.kind === "ready") {
      expect(latest.state.result.monthlyEmi).toBeCloseTo(10_258.27, 2);
    }

    const currencySelect = querySelect(el.shadowRoot, "select.currency-select");
    await act(async () => {
      setSelectValue(currencySelect, "USD");
    });
    await flushUi();
    expect(el.shadowRoot?.querySelector("output.emi-figure")?.textContent).toBe("$10,258.27");

    const monthsRadio = queryInput(el.shadowRoot, 'input[type="radio"][value="months"]');
    await act(async () => {
      monthsRadio.click();
    });
    await flushUi();
    const tenureInput = queryInput(el.shadowRoot, 'input[name="tenure"]');
    expect(tenureInput.value).toBe("60");

    await act(async () => {
      setInputValue(tenureInput, "18");
    });
    await flushUi();
    const yearsRadio = queryInput(el.shadowRoot, 'input[type="radio"][value="years"]');
    await act(async () => {
      yearsRadio.click();
    });
    await flushUi();
    expect(tenureInput.value).toBe("2");
    expect(el.shadowRoot?.textContent).toContain("Converted 18 months to 2 years");
  });

  it("validates invalid inputs on change/submit, handles 0% rate, and toggles loading state", async () => {
    const el = createCalculator();
    el.setAttribute("amount", "12000");
    el.setAttribute("rate", "0");
    el.setAttribute("tenure", "12");
    el.setAttribute("tenure-unit", "months");
    el.setAttribute("currency", "USD");
    await mountCalculator(el);

    expect(el.shadowRoot?.querySelector("output.emi-figure")?.textContent).toBe("$1,000.00");
    expect(el.shadowRoot?.querySelector(".share-segment.is-interest")).toBeNull();

    const rateInput = queryInput(el.shadowRoot, 'input[name="rate"]');
    await act(async () => {
      setInputValue(rateInput, "-5");
    });
    await flushUi();

    expect(rateInput.getAttribute("aria-invalid")).toBe("true");
    expect(el.shadowRoot?.textContent).toContain("Interest rate cannot be negative.");

    const submitBtn = queryButton(el.shadowRoot, 'button[type="submit"]');
    await act(async () => {
      submitBtn.click();
    });
    await flushUi();
    expect(el.shadowRoot?.activeElement).toBe(rateInput);
    expect(el.shadowRoot?.textContent).toContain("Fix 1 highlighted field");

    await act(async () => {
      el.setAttribute("loading", "");
    });
    await flushUi();
    expect(el.shadowRoot?.textContent).toContain("Updating loan figures");
    expect(rateInput.disabled).toBe(true);

    await act(async () => {
      el.removeAttribute("loading");
    });
    await flushUi();
    expect(el.shadowRoot?.textContent).toContain("Cannot calculate yet");
    expect(rateInput.disabled).toBe(false);
  });

  it("expands and collapses the yearly amortization schedule and toggles dark theme", async () => {
    let emittedTheme = "";
    const el = createCalculator();
    el.addEventListener("theme-change", (event) => {
      if (event instanceof CustomEvent && typeof event.detail?.theme === "string") {
        emittedTheme = event.detail.theme;
      }
    });
    el.setAttribute("amount", "100000");
    el.setAttribute("rate", "10");
    el.setAttribute("tenure", "2");
    el.setAttribute("tenure-unit", "years");
    el.setAttribute("currency", "USD");
    await mountCalculator(el);

    const scheduleBtn = queryButton(el.shadowRoot, "button.schedule-toggle");
    await act(async () => {
      scheduleBtn.click();
    });
    await flushUi();
    expect(scheduleBtn.getAttribute("aria-expanded")).toBe("true");
    const rows = el.shadowRoot?.querySelectorAll("table.schedule-table tbody tr");
    expect(rows).toHaveLength(2);
    expect(rows?.[1]?.lastElementChild?.textContent).toBe("$0.00");

    await act(async () => {
      scheduleBtn.click();
    });
    await flushUi();
    expect(scheduleBtn.getAttribute("aria-expanded")).toBe("false");

    const themeBtn = queryButton(el.shadowRoot, "button.theme-toggle");
    await act(async () => {
      themeBtn.click();
    });
    await flushUi();
    expect(el.getAttribute("data-theme")).toBe("dark");
    expect(themeBtn.getAttribute("aria-pressed")).toBe("true");
    expect(emittedTheme).toBe("dark");
  });
});
