import type { AuthState } from "@/types";
import type { Theme } from "@/theme";

const AUTH_LABELS: Record<AuthState, { label: string }> = {
  unconfigured: { label: "OAuth ej konfigurerad" },
  logged_out:   { label: "Ej inloggad" },
  logged_in:    { label: "Inloggad · fredrik@ucr.se" },
  cached:       { label: "Cachad katalog · 3 dagar sedan" },
  dev:          { label: "Dev-läge · lokal katalog" },
};

interface Props {
  authState: AuthState;
  isDark: boolean;
  onToggleTheme: () => void;
  onOpenSettings: () => void;
  t: Theme;
}

export function Header({ authState, isDark, onToggleTheme, onOpenSettings, t }: Props) {
  const authColor: Record<AuthState, string> = {
    logged_in:    t.syncDot,
    cached:       t.warnColor,
    unconfigured: t.textDim,
    logged_out:   t.textDim,
    dev:          t.infoColor,
  };

  return (
    <div style={{
      borderBottom: `1px solid ${t.panelBorder}`, padding: "0 24px",
      display: "flex", alignItems: "center", justifyContent: "space-between",
      height: "56px", background: t.headerBg, flexShrink: 0,
    }}>
      {/* Logo */}
      <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
        <div style={{
          width: "28px", height: "28px",
          background: "linear-gradient(135deg,#2A6496,#1E8449)",
          borderRadius: "6px", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "14px",
        }}>
          ◆
        </div>
        <span style={{ fontWeight: 700, fontSize: "15px", color: t.text, letterSpacing: "-0.02em" }}>
          UCR Claude Hub
        </span>
        <span style={{
          fontSize: "10px", fontFamily: "'DM Mono',monospace",
          color: "#2A6496", background: "#2A649614", border: "1px solid #2A649630",
          borderRadius: "3px", padding: "1px 6px",
        }}>
          v0.1
        </span>
      </div>

      {/* Right side */}
      <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
        {/* Auth status – clickable, opens settings */}
        <button onClick={onOpenSettings} style={{
          display: "flex", alignItems: "center", gap: "6px",
          background: "none", border: "none", cursor: "pointer",
          padding: "4px 8px", borderRadius: "5px",
        }}>
          <div style={{ width: "6px", height: "6px", borderRadius: "50%", background: authColor[authState], flexShrink: 0 }} />
          <span style={{ fontSize: "11px", color: t.textSubtle, fontFamily: "'DM Mono',monospace" }}>
            {AUTH_LABELS[authState].label}
          </span>
        </button>

        {/* Theme toggle */}
        <button onClick={onToggleTheme} style={{
          background: t.activeNavBg, border: `1px solid ${t.panelBorder}`,
          borderRadius: "6px", padding: "5px 11px", cursor: "pointer",
          display: "flex", alignItems: "center", gap: "5px",
        }}>
          <span style={{ fontSize: "13px" }}>{isDark ? "☀️" : "🌙"}</span>
          <span style={{ fontSize: "12px", color: t.textSubtle, fontFamily: "'Outfit',sans-serif" }}>
            {isDark ? "Ljust" : "Mörkt"}
          </span>
        </button>
      </div>
    </div>
  );
}
