import type { HTMLAttributes, RefAttributes } from "react";

declare module "react" {
  namespace JSX {
    interface IntrinsicElements {
      "loan-emi-calculator": HTMLAttributes<HTMLElement> &
        RefAttributes<HTMLElement> & {
          amount?: string;
          rate?: string;
          tenure?: string;
          "tenure-unit"?: string;
          currency?: string;
          theme?: string;
          loading?: boolean | string;
        };
    }
  }
}
