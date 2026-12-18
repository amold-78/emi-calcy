import { StrictMode, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import type { EmiChangeDetail } from "./components/LoanEmiCalculator";
import type { ThemeMode } from "./lib/emi";
import { registerLoanEmiCalculator } from "./web-component";
import "./styles/demo.css";

registerLoanEmiCalculator();

function buildSnippet(detail: EmiChangeDetail | null, loading: boolean): string {
  const attrs: string[] = [];
  const amount = detail ? detail.inputs.amount.trim() : "500000";
  const rate = detail ? detail.inputs.rate.trim() : "8.5";
  const tenure = detail ? detail.inputs.tenure.trim() : "5";
  const tenureUnit = detail?.inputs.tenureUnit ?? "years";
  const currency = detail?.inputs.currency ?? "INR";
  const theme = detail?.theme ?? "light";

  if (amount) attrs.push(`amount="${amount}"`);
  if (rate) attrs.push(`rate="${rate}"`);
  if (tenure) attrs.push(`tenure="${tenure}"`);
  attrs.push(`tenure-unit="${tenureUnit}"`);
  attrs.push(`currency="${currency}"`);
  attrs.push(`theme="${theme}"`);
  if (loading) attrs.push("loading");

  return `<loan-emi-calculator ${attrs.join(" ")}></loan-emi-calculator>`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isThemeMode(value: unknown): value is ThemeMode {
  return value === "light" || value === "dark";
}

function isEmiChangeDetail(value: unknown): value is EmiChangeDetail {
  if (!isRecord(value)) return false;
  if (!isThemeMode(value.theme)) return false;
  if (!isRecord(value.inputs) || !isRecord(value.state)) return false;
  return (
    typeof value.inputs.amount === "string" &&
    typeof value.inputs.rate === "string" &&
    typeof value.inputs.tenure === "string" &&
    typeof value.inputs.tenureUnit === "string" &&
    typeof value.inputs.currency === "string" &&
    typeof value.state.kind === "string"
  );
}

function isThemeChangeDetail(value: unknown): value is { theme: ThemeMode } {
  return isRecord(value) && isThemeMode(value.theme);
}

function DemoApp() {
  const hostRef = useRef<HTMLElement>(null);
  const [latestDetail, setLatestDetail] = useState<EmiChangeDetail | null>(null);
  const [simLoading, setSimLoading] = useState(false);
  const [theme, setTheme] = useState<ThemeMode>("light");
  const [copyMessage, setCopyMessage] = useState("");
  const [embedOpen, setEmbedOpen] = useState(false);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    const handleEmiChange = (event: Event) => {
      if (!(event instanceof CustomEvent) || !isEmiChangeDetail(event.detail)) {
        return;
      }
      setLatestDetail(event.detail);
      setTheme(event.detail.theme);
    };

    const handleThemeChange = (event: Event) => {
      if (!(event instanceof CustomEvent) || !isThemeChangeDetail(event.detail)) {
        return;
      }
      setTheme(event.detail.theme);
    };

    el.addEventListener("emi-change", handleEmiChange);
    el.addEventListener("theme-change", handleThemeChange);
    return () => {
      el.removeEventListener("emi-change", handleEmiChange);
      el.removeEventListener("theme-change", handleThemeChange);
    };
  }, []);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    if (simLoading) {
      el.setAttribute("loading", "");
    } else {
      el.removeAttribute("loading");
    }
  }, [simLoading]);

  const snippet = buildSnippet(latestDetail, simLoading);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(snippet);
      setCopyMessage("Snippet copied.");
    } catch {
      setCopyMessage("Copy failed. Select the snippet text manually.");
    }
  }

  return (
    <div className="page-shell">
      <header className="page-header">
        <h1>Loan EMI calculator</h1>
        <p className="page-lead">
          React-powered Shadow DOM web component (<code>&lt;loan-emi-calculator&gt;</code>) for monthly payment, total interest, and yearly amortization.
        </p>
      </header>

      <main className="page-main">
        <loan-emi-calculator
          ref={hostRef}
          amount="500000"
          rate="8.5"
          tenure="5"
          tenure-unit="years"
          currency="INR"
          theme="light"
        />

        <details
          className="embed-details"
          onToggle={(event) => setEmbedOpen(event.currentTarget.open)}
        >
          <summary className="embed-summary">
            <span>Embed snippet and loading state preview</span>
            <span className="embed-summary-hint">
              {embedOpen ? "Collapse" : "Expand"}
            </span>
          </summary>
          <div className="embed-content">
            <pre className="snippet-box">
              <code>{snippet}</code>
            </pre>
            <div className="embed-actions">
              <button type="button" className="demo-btn" onClick={handleCopy}>
                Copy snippet
              </button>
              <button
                type="button"
                className={simLoading ? "demo-btn is-active" : "demo-btn"}
                aria-pressed={simLoading}
                onClick={() => setSimLoading((current) => !current)}
              >
                {simLoading ? "Stop loading preview" : "Preview loading state"}
              </button>
              {copyMessage && (
                <span className="copy-status" role="status" aria-live="polite">
                  {copyMessage}
                </span>
              )}
            </div>
          </div>
        </details>
      </main>

      <footer className="page-footer">
        Custom element tag: <code>&lt;loan-emi-calculator&gt;</code>. Dispatches <code>emi-change</code> and <code>theme-change</code> events with <code>bubbles: true</code> and <code>composed: true</code>.
      </footer>
    </div>
  );
}

const rootEl = document.getElementById("demo-root");
if (rootEl) {
  createRoot(rootEl).render(
    <StrictMode>
      <DemoApp />
    </StrictMode>
  );
}
