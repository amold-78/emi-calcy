import { createRoot, type Root } from "react-dom/client";
import {
  type EmiChangeDetail,
  LoanEmiCalculator,
} from "./components/LoanEmiCalculator";
import {
  type CurrencyCode,
  type TenureUnit,
  type ThemeMode,
  parseCurrency,
  parseTenureUnit,
  parseThemeMode,
} from "./lib/emi";
import calculatorCss from "./styles/calculator.css?inline";

export const LOAN_EMI_TAG_NAME = "loan-emi-calculator";

export class LoanEmiCalculatorElement extends HTMLElement {
  static observedAttributes = [
    "amount",
    "rate",
    "tenure",
    "tenure-unit",
    "currency",
    "theme",
    "loading",
  ];

  private shadow: ShadowRoot;
  private mountPoint: HTMLDivElement;
  private root: Root | null = null;
  private currentTheme: ThemeMode = "light";

  constructor() {
    super();
    this.shadow = this.attachShadow({ mode: "open" });

    const styleEl = document.createElement("style");
    styleEl.textContent = calculatorCss;

    this.mountPoint = document.createElement("div");
    this.shadow.append(styleEl, this.mountPoint);
  }

  connectedCallback(): void {
    this.syncHostTheme();
    if (!this.root) {
      this.root = createRoot(this.mountPoint);
    }
    this.render();
  }

  disconnectedCallback(): void {
    this.root?.unmount();
    this.root = null;
  }

  attributeChangedCallback(): void {
    this.syncHostTheme();
    if (this.root) {
      this.render();
    }
  }

  get amount(): string {
    return this.getAttribute("amount") ?? "";
  }
  set amount(value: string) {
    this.setOrRemove("amount", value);
  }

  get rate(): string {
    return this.getAttribute("rate") ?? "";
  }
  set rate(value: string) {
    this.setOrRemove("rate", value);
  }

  get tenure(): string {
    return this.getAttribute("tenure") ?? "";
  }
  set tenure(value: string) {
    this.setOrRemove("tenure", value);
  }

  get tenureUnit(): TenureUnit {
    return parseTenureUnit(this.getAttribute("tenure-unit"), "years");
  }
  set tenureUnit(value: TenureUnit) {
    this.setAttribute("tenure-unit", parseTenureUnit(value, "years"));
  }

  get currency(): CurrencyCode {
    return parseCurrency(this.getAttribute("currency"), "INR");
  }
  set currency(value: CurrencyCode) {
    this.setAttribute("currency", parseCurrency(value, "INR"));
  }

  get theme(): ThemeMode {
    return parseThemeMode(this.getAttribute("theme"), this.currentTheme);
  }
  set theme(value: ThemeMode) {
    this.setAttribute("theme", parseThemeMode(value, "light"));
  }

  get loading(): boolean {
    return this.hasAttribute("loading");
  }
  set loading(value: boolean) {
    if (value) {
      this.setAttribute("loading", "");
    } else {
      this.removeAttribute("loading");
    }
  }

  private setOrRemove(name: string, value: string): void {
    if (value === "") {
      this.removeAttribute(name);
    } else {
      this.setAttribute(name, value);
    }
  }

  private syncHostTheme(): void {
    this.currentTheme = parseThemeMode(this.getAttribute("theme"), "light");
    this.setAttribute("data-theme", this.currentTheme);
  }

  private handleStateChange = (detail: EmiChangeDetail): void => {
    this.dispatchEvent(
      new CustomEvent<EmiChangeDetail>("emi-change", {
        detail,
        bubbles: true,
        composed: true,
      })
    );
  };

  private handleThemeChange = (nextTheme: ThemeMode): void => {
    this.currentTheme = nextTheme;
    this.setAttribute("data-theme", nextTheme);
    this.setAttribute("theme", nextTheme);
    this.dispatchEvent(
      new CustomEvent<{ theme: ThemeMode }>("theme-change", {
        detail: { theme: nextTheme },
        bubbles: true,
        composed: true,
      })
    );
  };

  private render(): void {
    this.root?.render(
      <LoanEmiCalculator
        amount={this.amount}
        rate={this.rate}
        tenure={this.tenure}
        tenureUnit={this.tenureUnit}
        currency={this.currency}
        theme={this.currentTheme}
        loading={this.loading}
        onStateChange={this.handleStateChange}
        onThemeChange={this.handleThemeChange}
      />
    );
  }
}

export function registerLoanEmiCalculator(tagName = LOAN_EMI_TAG_NAME): void {
  if (typeof customElements === "undefined") return;
  if (!customElements.get(tagName)) {
    customElements.define(tagName, LoanEmiCalculatorElement);
  }
}
