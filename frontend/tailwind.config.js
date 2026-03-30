/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        background: "var(--color-background)",
        surface: "var(--color-surface)",
        surfaceElevated: "var(--color-surface-elevated)",
        border: "var(--color-border)",
        accent: "var(--color-accent)",
        accentHover: "var(--color-accent-hover)",
        success: "var(--color-success)",
        textPrimary: "var(--color-text-primary)",
        textSecondary: "var(--color-text-secondary)",
        textMuted: "var(--color-text-muted)",
        danger: "var(--color-danger)",
        sentBubble: "var(--color-sent-bubble)",
        sentBubbleText: "var(--color-sent-bubble-text)",
        headerBg: "var(--color-header-bg)",
        headerText: "var(--color-header-text)",
        chatBg: "var(--color-chat-bg)",
        chatEmptyBg: "var(--color-chat-empty-bg)",
        chatEmptyText: "var(--color-chat-empty-text)",
      },
      fontFamily: {
        sans: ["Inter", "sans-serif"],
      },
    },
  },
  plugins: [],
};
