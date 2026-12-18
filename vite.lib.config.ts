import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  define: {
    "process.env.NODE_ENV": JSON.stringify("production"),
  },
  build: {
    outDir: "dist-lib",
    emptyOutDir: true,
    lib: {
      entry: "src/index.ts",
      name: "LoanEmiCalculator",
      formats: ["es", "umd"],
      fileName: (format) =>
        format === "es" ? "loan-emi-calculator.js" : "loan-emi-calculator.umd.cjs",
    },
  },
});
