import type { Theme } from "@/theme";
import type { Source } from "@/types";

export function Badge({ label, color }: { label: string; color: string }) {
  return (
    <span style={{
      fontSize: "10px", fontFamily: "'DM Mono',monospace", letterSpacing: "0.05em",
      padding: "2px 7px", borderRadius: "3px",
      background: color + "22", color, border: `1px solid ${color}44`, fontWeight: 500,
    }}>
      {label}
    </span>
  );
}

export function SourceBadge({ source, t }: { source: Source; t: Theme }) {
  const wsl = source === "wsl";
  return (
    <span style={{
      fontSize: "9px", fontFamily: "'DM Mono',monospace", padding: "1px 6px", borderRadius: "2px",
      background: wsl ? t.wslBg : t.winBg,
      color: wsl ? t.wslColor : t.winColor,
      border: `1px solid ${wsl ? t.wslBorder : t.winBorder}`,
    }}>
      {wsl ? "WSL" : "Windows"}
    </span>
  );
}

export function BranchBadge({ branch, t }: { branch: string; t: Theme }) {
  const isMain = branch === "main" || branch === "master";
  return (
    <span style={{
      fontSize: "9px", fontFamily: "'DM Mono',monospace", padding: "1px 8px", borderRadius: "2px",
      background: isMain ? t.activeNavBg : "#1E844918",
      color: isMain ? t.textMuted : "#1E8449",
      border: `1px solid ${isMain ? t.panelBorder : "#1E844930"}`,
    }}>
      🌿 {branch}
    </span>
  );
}

export function UpdateBadge({ t }: { t: Theme }) {
  return (
    <span style={{
      fontSize: "9px", fontFamily: "'DM Mono',monospace", padding: "1px 7px", borderRadius: "2px",
      background: t.warnBg, color: t.warnColor, border: `1px solid ${t.warnBorder}`,
    }}>
      ↑ Uppdatering
    </span>
  );
}

export function InfoBanner({
  icon, text, color, bg, border, action, actionLabel,
}: {
  icon: string; text: string; color: string; bg: string; border: string;
  action?: () => void; actionLabel?: string;
}) {
  return (
    <div style={{
      background: bg, border: `1px solid ${border}`, borderRadius: "8px",
      padding: "12px 14px", display: "flex", alignItems: "center", gap: "10px",
    }}>
      <span style={{ fontSize: "16px", flexShrink: 0 }}>{icon}</span>
      <span style={{ fontSize: "12px", color, fontFamily: "'Outfit',sans-serif", flex: 1, lineHeight: 1.5 }}>{text}</span>
      {action && actionLabel && (
        <button onClick={action} style={{
          background: "none", border: `1px solid ${border}`, borderRadius: "5px",
          color, fontFamily: "'Outfit',sans-serif", fontSize: "11px", fontWeight: 600,
          padding: "5px 10px", cursor: "pointer", flexShrink: 0, whiteSpace: "nowrap",
        }}>
          {actionLabel}
        </button>
      )}
    </div>
  );
}
