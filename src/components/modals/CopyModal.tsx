import { useState } from "react";
import type { CatalogItem, ProjectFolder } from "@/types";
import type { Theme } from "@/theme";

interface Props {
  item: CatalogItem;
  folders: ProjectFolder[];
  onClose: () => void;
  t: Theme;
}

export function CopyModal({ item, folders, onClose, t }: Props) {
  const [dest, setDest] = useState<"personal" | "project">("personal");
  const [projectFolder, setProjectFolder] = useState(folders[0]?.path ?? "");
  const [done, setDone] = useState(false);

  const slugName = item.name.toLowerCase().replace(/ /g, "-");
  const destPath = dest === "personal"
    ? `~/.claude/skills/${slugName}/`
    : `${projectFolder}\\.claude\\skills\\${slugName}\\`;

  const modalStyle: React.CSSProperties = {
    position: "fixed", inset: 0, background: t.modalOverlay,
    display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000,
  };
  const boxStyle: React.CSSProperties = {
    background: t.modalBg, border: `1px solid ${t.panelBorder}`,
    borderRadius: "12px", padding: "28px", width: "460px",
    display: "flex", flexDirection: "column", gap: "20px",
    boxShadow: "0 24px 48px rgba(0,0,0,0.4)",
  };

  if (done) {
    return (
      <div style={modalStyle}>
        <div style={{ ...boxStyle, alignItems: "center", textAlign: "center", paddingTop: "36px", paddingBottom: "36px" }}>
          <span style={{ fontSize: "40px" }}>✅</span>
          <div>
            <div style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 700, fontSize: "15px", color: t.text, marginBottom: "6px" }}>Kopierad!</div>
            <div style={{ fontSize: "11px", color: t.codePath, fontFamily: "'DM Mono',monospace" }}>{destPath}</div>
          </div>
          <div style={{ display: "flex", gap: "8px" }}>
            <Btn label="Stäng" onClick={onClose} t={t} />
            <Btn label="Öppna i Utforskaren" onClick={onClose} t={t} primary />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={modalStyle}>
      <div style={boxStyle}>
        <div>
          <div style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 700, fontSize: "16px", color: t.text, marginBottom: "4px" }}>
            Kopiera {item.icon} {item.name}
          </div>
          <div style={{ fontSize: "12px", color: t.textMuted }}>Välj destination för kopian</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
          {([
            { id: "personal", label: "Personlig katalog", desc: "~/.claude/skills/  (tillgänglig i alla projekt)", icon: "👤" },
            { id: "project",  label: "Projektkatalog",    desc: "Välj ett av dina lokala projekt-repos",           icon: "📁" },
          ] as const).map((opt) => (
            <div key={opt.id} onClick={() => setDest(opt.id)} style={{
              background: dest === opt.id ? t.cardBgSelected : t.cardBg,
              border: `1px solid ${dest === opt.id ? "#2A649666" : t.cardBorder}`,
              borderRadius: "8px", padding: "12px 14px", cursor: "pointer",
              display: "flex", gap: "12px", alignItems: "flex-start",
            }}>
              <span style={{ fontSize: "18px", marginTop: "1px" }}>{opt.icon}</span>
              <div style={{ flex: 1 }}>
                <div style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 600, fontSize: "13px", color: t.text }}>{opt.label}</div>
                <div style={{ fontSize: "11px", color: t.textMuted, fontFamily: "'DM Mono',monospace", marginTop: "2px" }}>{opt.desc}</div>
              </div>
              <div style={{
                width: "16px", height: "16px", borderRadius: "50%", flexShrink: 0, marginTop: "2px",
                border: `2px solid ${dest === opt.id ? "#2A6496" : t.textDim}`,
                background: dest === opt.id ? "#2A6496" : "none",
              }} />
            </div>
          ))}
        </div>

        {dest === "project" && folders.length > 0 && (
          <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
            <div style={{ fontSize: "11px", color: t.textDim, fontFamily: "'DM Mono',monospace", textTransform: "uppercase", letterSpacing: "0.08em" }}>
              Välj projektkatalog
            </div>
            <select value={projectFolder} onChange={(e) => setProjectFolder(e.target.value)} style={{
              background: t.inputBg, border: `1px solid ${t.cardBorder}`, borderRadius: "6px",
              padding: "9px 12px", fontFamily: "'DM Mono',monospace", fontSize: "12px",
              color: t.codePath, outline: "none", cursor: "pointer",
            }}>
              {folders.map((f) => <option key={f.id} value={f.path}>{f.path}</option>)}
            </select>
            <div style={{ fontSize: "11px", color: t.textDim }}>
              Placeras i: <code style={{ color: t.codePath, fontFamily: "'DM Mono',monospace" }}>{destPath}</code>
            </div>
          </div>
        )}

        <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end" }}>
          <Btn label="Avbryt" onClick={onClose} t={t} />
          <Btn label="Kopiera" onClick={() => setDone(true)} t={t} primary />
        </div>
      </div>
    </div>
  );
}

function Btn({ label, onClick, t, primary }: { label: string; onClick: () => void; t: Theme; primary?: boolean }) {
  return (
    <button onClick={onClick} style={{
      background: primary ? "#2A6496" : "none",
      border: `1px solid ${primary ? "transparent" : t.panelBorder}`,
      borderRadius: "7px", color: primary ? "white" : t.textMuted,
      fontFamily: "'Outfit',sans-serif", fontWeight: 600, fontSize: "13px",
      padding: "9px 18px", cursor: "pointer",
    }}>
      {label}
    </button>
  );
}
