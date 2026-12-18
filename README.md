# Loan EMI Calculator Web Component

A small loan EMI calculator built with React 19, TypeScript, and Vite, packaged as a Shadow DOM custom element (`<loan-emi-calculator>`).

## Features

- Inputs for loan amount, yearly interest rate (including `0%`), and repayment period in years or months.
- Quick-pick amount buttons (`₹1L` to `₹50L` for INR) and Indian lakh/crore shorthand (`₹5 lakh`, `₹1.25 crore`) for readability.
- Paired text inputs and range sliders with comma-grouped number support (`5,00,000` or `500,000`).
- Inline and summary validation for empty, non-numeric, negative, fractional tenure, and out-of-range values.
- Live outputs for monthly EMI, loan amount, total interest, total payable, and a where-your-money-goes proportion bar.
- Collapsible year-by-year repayment table.
- Explicit empty, loading (`loading` attribute), error, and ready states.
- Light and dark themes synced with the custom element host attribute (`data-theme`).
- Container-query layouts that reflow across narrow embeds, medium widths, and wide desktop containers.

## Formula

Standard reducing-balance formula:

```text
EMI = P * r * (1 + r)^n / ((1 + r)^n - 1)
```

Where `P` is the principal amount, `r` is the monthly interest rate (`annualRate / 12 / 100`), and `n` is the total number of monthly installments. When `annualRate` is `0`, `EMI = P / n`. The implementation uses `Math.expm1(n * Math.log1p(r))` for numerical accuracy at low interest rates.

## Usage

### As a web component

```html
<loan-emi-calculator
  amount="500000"
  rate="8.5"
  tenure="5"
  tenure-unit="years"
  currency="INR"
  theme="light"
></loan-emi-calculator>

<script type="module">
  import { registerLoanEmiCalculator } from "./src/index.ts";
  registerLoanEmiCalculator();

  const calc = document.querySelector("loan-emi-calculator");
  calc.addEventListener("emi-change", (event) => {
    console.log(event.detail);
  });
</script>
```

### Attributes

| Attribute | Values | Default |
| --- | --- | --- |
| `amount` | Number from `1` to `1,000,000,000` | empty |
| `rate` | Number from `0` to `100` (percent per year) | empty |
| `tenure` | Whole number (`1` to `50` years, or `1` to `600` months) | empty |
| `tenure-unit` | `years` or `months` | `years` |
| `currency` | `INR`, `USD`, `EUR`, or `GBP` | `INR` |
| `theme` | `light` or `dark` | `light` |
| `loading` | Boolean attribute | absent |

### Events

- `emi-change`: dispatched when inputs, theme, or calculation state change. `event.detail` contains `{ state, inputs, theme }`.
- `theme-change`: dispatched when the user clicks the theme toggle button inside the component. `event.detail` contains `{ theme }`.

### As a React component

```tsx
import { LoanEmiCalculator } from "./src";

export function Example() {
  return (
    <LoanEmiCalculator
      amount="25000"
      rate="7.25"
      tenure="36"
      tenureUnit="months"
      currency="USD"
    />
  );
}
```

## Validation rules

- Loan amount: required, finite number (plain or comma-grouped), `1` to `1,000,000,000`.
- Interest rate: required, finite number, `0` to `100`.
- Tenure: required, whole integer, `1` to `50` years or `1` to `600` months.
- Switching from months to years rounds to the nearest whole year and shows a note when rounded.

## Development

```bash
pnpm install
pnpm dev
pnpm test
pnpm typecheck
pnpm build
pnpm build:lib
```

## Publish to GitHub or CodeSandbox

This repository includes `.codesandbox/tasks.json` so it runs directly once imported into CodeSandbox from GitHub.

```bash
git remote add origin https://github.com/<your-username>/loan-emi-calculator.git
git push -u origin main
```

After pushing to GitHub, open `https://codesandbox.io/p/github/<your-username>/loan-emi-calculator` to launch it in CodeSandbox.
