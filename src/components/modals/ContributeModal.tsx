import { useState } from "react";
import type { CatalogItem } from "@/types";
import type { Theme } from "@/theme";
import { InfoBanner } from "../Badges";

interface Props {
  item: CatalogItem;
  onClose: () => void;
  t: Theme;
}

export function ContributeModal({ item, onClose, t }: Props) {
  const [step, setStep] = useState<1 | 2>(1);
  const [title, setTitle] = useState(`Förbättring av ${item.name}`);
  const [desc, setDesc] = useState("");

  const inputStyle: React.CSSProperties = {
    width: "100%", background: t.inputBg, border: `1px solid ${t.cardBorder}`,
    borderRadius: "6px", padding: "9px 12px", fontFamily: "'Outfit',sans-serif",
    fontSize: "13px", color: t.text, outline: "none", boxSizing: "border-box",
  };

  return (
    <div style={{ position: "fixed", inset: 0, background: t.modalOverlay, display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000 }}>
      <div style={{
        background: t.modalBg, border: `1px solid ${t.panelBorder}`,
        borderRadius: "12px", padding: "28px", width: "500px",
        display: "flex", flexDirection: "column", gap: "20px",
        boxShadow: "0 24px 48px rgba(0,0,0,0.4)",
      }}>
        {step === 1 ? (
          <>
            <div>
              <div style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 700, fontSize: "16px", color: t.text, marginBottom: "6px" }}>
                Föreslå till UCR · {item.icon} {item.name}
              </div>
              <div style={{ fontSize: "12px", color: t.textMuted, lineHeight: 1.6 }}>
                Din lokala version skickas som ett pull request till{" "}
                <code style={{ fontFamily: "'DM Mono',monospace", color: t.codePath }}>ucr-claude-hub</code> på Bitbucket.
                Någon i teamet granskar och godkänner.
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div>
                <div style={{ fontSize: "11px", color: t.textDim, fontFamily: "'DM Mono',monospace", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: "6px" }}>
                  PR-titel
                </div>
                <input value={title} onChange={(e) => setTitle(e.target.value)} style={inputStyle} />
              </div>
              <div>
                <div style={{ fontSize: "11px", color: t.textDim, fontFamily: "'DM Mono',monospace", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: "6px" }}>
                  Beskriv ändringarna
                </div>
                <textarea value={desc} onChange={(e) => setDesc(e.target.value)} rows={4}
                  placeholder="Vad har du förbättrat, och varför skulle det vara värdefullt för hela UCR?"
                  style={{ ...inputStyle, resize: "vertical" }} />
              </div>
            </div>

            <InfoBanner
              icon="ℹ️"
              text="PR:et öppnas i din webbläsare på Bitbucket. Du kan granska och justera innan du skickar."
              color={t.infoColor} bg={t.infoBg} border={t.infoBorder}
            />

            <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end" }}>
              <button onClick={onClose} style={{ background: "none", border: `1px solid ${t.panelBorder}`, borderRadius: "7px", color: t.textMuted, fontFamily: "'Outfit',sans-serif", fontWeight: 600, fontSize: "13px", padding: "9px 18px", cursor: "pointer" }}>
                Avbryt
              </button>
              <button onClick={() => setStep(2)} style={{ background: "#2A6496", border: "none", borderRadius: "7px", color: "white", fontFamily: "'Outfit',sans-serif", fontWeight: 600, fontSize: "13px", padding: "9px 18px", cursor: "pointer" }}>
                Öppna PR i Bitbucket →
              </button>
            </div>
          </>
        ) : (
          <div style={{ textAlign: "center", padding: "16px 0", display: "flex", flexDirection: "column", gap: "16px", alignItems: "center" }}>
            <span style={{ fontSize: "40px" }}>🌿</span>
            <div>
              <div style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 700, fontSize: "15px", color: t.text, marginBottom: "6px" }}>
                Bitbucket öppnas i webbläsaren
              </div>
              <div style={{ fontSize: "12px", color: t.textMuted, lineHeight: 1.6 }}>
                PR:et är förifyllt med din beskrivning. Granska diff:en och klicka "Create pull request" i Bitbucket.
              </div>
            </div>
            <button onClick={onClose} style={{ background: t.activeNavBg, border: `1px solid ${t.panelBorder}`, borderRadius: "7px", color: t.text, fontFamily: "'Outfit',sans-serif", fontWeight: 600, fontSize: "13px", padding: "9px 18px", cursor: "pointer" }}>
              Stäng
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
