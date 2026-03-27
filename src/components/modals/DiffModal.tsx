import type { CatalogItem } from "@/types";
import type { Theme } from "@/theme";
import type { DiffLine } from "@/types";

// Placeholder diff – in production this comes from a Tauri command
// that reads both files and computes a real diff
const PLACEHOLDER_DIFF: DiffLine[] = [
  { type: "ctx", line: "name: SAS Migration" },
  { type: "ctx", line: "description: Migrate SAS to Python/Polars" },
  { type: "ctx", line: "" },
  { type: "ctx", line: "## Regler" },
  { type: "rem", line: "-  Använd alltid method chaining" },
  { type: "add", line: "+  Använd alltid method chaining i Polars" },
  { type: "add", line: "+  Undvik collect() i mellansteg" },
  { type: "ctx", line: "" },
  { type: "ctx", line: "## SAS Special Missing" },
  { type: "ctx", line: "  Mappa .A-.Z till sentinel strings" },
  { type: "rem", line: "-  Sentinel format: '__missing_A__'" },
  { type: "add", line: "+  Sentinel format: 'MISSING_A' (uppdaterat 2025-03)" },
  { type: "ctx", line: "" },
  { type: "ctx", line: "## ClickHouse output" },
  { type: "add", line: "+  Partitionera alltid på år (toYear(datum_kolumn))" },
  { type: "add", line: "+  Sparse index på personnummer-hash" },
];

interface Props {
  item: CatalogItem;
  onClose: () => void;
  t: Theme;
}

export function DiffModal({ item, onClose, t }: Props) {
  const localVersion = "localVersion" in item ? item.localVersion : "?";
  const orgVersion   = "orgVersion"   in item ? item.orgVersion   : "?";

  return (
    <div style={{ position: "fixed", inset: 0, background: t.modalOverlay, display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000 }}>
      <div style={{
        background: t.modalBg, border: `1px solid ${t.panelBorder}`,
        borderRadius: "12px", padding: "28px", width: "640px", maxHeight: "80vh",
        display: "flex", flexDirection: "column", gap: "20px",
        boxShadow: "0 24px 48px rgba(0,0,0,0.4)",
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div>
            <div style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 700, fontSize: "16px", color: t.text, marginBottom: "4px" }}>
              {item.icon} {item.name} · Jämförelse
            </div>
            <div style={{ display: "flex", gap: "16px", fontSize: "12px", fontFamily: "'DM Mono',monospace" }}>
              <span style={{ color: t.diffRemColor }}>− Din version {localVersion}</span>
              <span style={{ color: t.diffAddColor }}>+ UCR v{orgVersion}</span>
            </div>
          </div>
          <button onClick={onClose} style={{ background: "none", border: "none", color: t.textSubtle, cursor: "pointer", fontSize: "18px" }}>✕</button>
        </div>

        <div style={{ overflow: "auto", flex: 1, borderRadius: "8px", border: `1px solid ${t.panelBorder}`, fontFamily: "'DM Mono',monospace", fontSize: "12px", lineHeight: 1.7 }}>
          {PLACEHOLDER_DIFF.map((row, i) => (
            <div key={i} style={{
              padding: "1px 14px", whiteSpace: "pre",
              background: row.type === "add" ? t.diffAddBg : row.type === "rem" ? t.diffRemBg : "transparent",
              color: row.type === "add" ? t.diffAddColor : row.type === "rem" ? t.diffRemColor : t.textMuted,
              borderLeft: row.type === "add" ? `3px solid ${t.diffAddColor}44` : row.type === "rem" ? `3px solid ${t.diffRemColor}44` : "3px solid transparent",
            }}>
              {row.line || " "}
            </div>
          ))}
        </div>

        <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end" }}>
          <button onClick={onClose} style={{ background: "none", border: `1px solid ${t.panelBorder}`, borderRadius: "7px", color: t.textMuted, fontFamily: "'Outfit',sans-serif", fontWeight: 600, fontSize: "13px", padding: "9px 18px", cursor: "pointer" }}>
            Stäng
          </button>
          <button onClick={onClose} style={{ background: t.warnBg, border: `1px solid ${t.warnBorder}`, borderRadius: "7px", color: t.warnColor, fontFamily: "'Outfit',sans-serif", fontWeight: 600, fontSize: "13px", padding: "9px 18px", cursor: "pointer" }}>
            Uppdatera min kopia →
          </button>
        </div>
      </div>
    </div>
  );
}
