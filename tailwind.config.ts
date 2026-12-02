import type { Config } from "tailwindcss";

export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: { DEFAULT: "#101828", soft: "#344054", muted: "#667085", faint: "#98A2B3" },
        line: { DEFAULT: "#EAECF0", strong: "#D0D5DD" },
        canvas: "#F8F9FB",
        brand: { 50: "#EFF4FF", 100: "#DCE7FE", 500: "#3D6DF2", 600: "#2E5BDB", 700: "#2347B0" },
        live: { 50: "#FEF3F2", 500: "#F04438", 700: "#B42318" },
        ok: { 50: "#ECFDF3", 600: "#079455", 700: "#067647" },
        wait: { 50: "#FFFAEB", 600: "#DC6803", 700: "#B54708" },
      },
      fontFamily: {
        sans: ["var(--font-body)", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "var(--font-body)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(16,24,40,.04), 0 1px 3px rgba(16,24,40,.06)",
        lift: "0 4px 8px -2px rgba(16,24,40,.08), 0 2px 4px -2px rgba(16,24,40,.04)",
        pop: "0 20px 24px -4px rgba(16,24,40,.10), 0 8px 8px -4px rgba(16,24,40,.04)",
      },
    },
  },
  plugins: [],
} satisfies Config;
