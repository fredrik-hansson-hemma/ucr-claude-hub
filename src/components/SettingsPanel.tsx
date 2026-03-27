import { useState } from "react";
import type { AuthState, ProjectFolder } from "@/types";
import type { Theme } from "@/theme";
import { InfoBanner } from "./Badges";

interface Props {
  authState: AuthState;
  setAuthState: (s: AuthState) => void;
  folders: ProjectFolder[];
  setFolders: (f: ProjectFolder[]) => void;
  t: Theme;
}

export function SettingsPanel({ authState, setAuthState, folders, setFolders, t }: Props) {
  const [newPath, setNewPath] = useState("");
  const [newSource, setNewSource] = useState<"windows" | "wsl">("windows");

  const addFolder = () => {
    const trimmed = newPath.trim();
    if (!trimmed) return;
    const newFolder: ProjectFolder = { id: Date.now().toString(), path: trimmed, source: newSource, found: 0, active: true, scanning: true };
    setFolders([...folders, newFolder]);
    setNewPath("");
    // Simulate scan
    setTimeout(() => {
      setFolders(folders.map((f) => f.scanning ? { ...f, scanning: false, found: Math.floor(Math.random() * 4) + 1 } : f).concat({ ...newFolder, scanning: false, found: Math.floor(Math.random() * 4) + 1 }));
    }, 1200);
  };

  const removeFolder = (id: string) => setFolders(folders.filter((f) => f.id !== id));
  const toggleFolder = (id: string) => setFolders(folders.map((f) => f.id === id ? { ...f, active: !f.active } : f));

  const sLabel = (s: string) => (
    <div style={{ fontSize: "11px", color: t.textDim, fontFamily: "'DM Mono',monospace", textTransform: "uppercase" as const, letterSpacing: "0.1em", marginBottom: "10px" }}>{s}</div>
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "32px" }}>
      <div>
        <h2 style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 700, fontSize: "18px", color: t.text, margin: "0 0 6px 0" }}>Inställningar</h2>
        <p style={{ fontSize: "13px", color: t.textMuted, margin: 0, lineHeight: 1.6 }}>
          Konfigurera Bitbucket-anslutning och projektkataloger.
        </p>
      </div>

      {/* ── Bitbucket auth ── */}
      <div>
        {sLabel("Bitbucket · UCR Gemensamt-katalog")}

        {authState === "unconfigured" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <InfoBanner icon="⚙️" text="OAuth Consumer är inte registrerad. UCR Gemensamt-katalogen är inte tillgänglig." color={t.warnColor} bg={t.warnBg} border={t.warnBorder} />
            <div style={{ background: t.cardBg, border: `1px solid ${t.cardBorder}`, borderRadius: "8px", padding: "16px", display: "flex", flexDirection: "column", gap: "12px" }}>
              <div style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 600, fontSize: "13px", color: t.text }}>Så här registrerar du OAuth Consumer</div>
              {[
                "Gå till Bitbucket workspace-inställningar → OAuth consumers",
                'Klicka "Add consumer" och fyll i namn: UCR Claude Hub',
                "Sätt Callback URL till: ucr-claude-hub://callback",
                "Ge permission: Repositories → Read",
                "Kopiera det genererade Client ID:t nedan",
              ].map((step, i) => (
                <div key={i} style={{ display: "flex", gap: "10px", alignItems: "flex-start" }}>
                  <span style={{ width: "20px", height: "20px", borderRadius: "50%", background: t.activeNavBg, border: `1px solid ${t.panelBorder}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "10px", fontFamily: "'DM Mono',monospace", color: t.textMuted, flexShrink: 0 }}>{i + 1}</span>
                  <span style={{ fontSize: "12px", color: t.textMuted, fontFamily: "'Outfit',sans-serif", lineHeight: 1.5 }}>{step}</span>
                </div>
              ))}
              <div style={{ display: "flex", gap: "8px" }}>
                <input placeholder="Klistra in Client ID här..." style={{ flex: 1, background: t.inputBg, border: `1px solid ${t.cardBorder}`, borderRadius: "6px", padding: "9px 12px", fontFamily: "'DM Mono',monospace", fontSize: "12px", color: t.text, outline: "none" }} />
                <button style={{ background: "#2A6496", border: "none", borderRadius: "6px", color: "white", fontFamily: "'Outfit',sans-serif", fontWeight: 600, fontSize: "12px", padding: "9px 16px", cursor: "pointer" }}>Spara</button>
              </div>
            </div>
          </div>
        )}

        {authState === "logged_out" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            <InfoBanner icon="🔒" text="Du är inte inloggad. Logga in med ditt Bitbucket-konto för att hämta UCR:s delade katalog." color={t.infoColor} bg={t.infoBg} border={t.infoBorder} />
            <button onClick={() => setAuthState("logged_in")} style={{ background: "#2A6496", border: "none", borderRadius: "8px", color: "white", fontFamily: "'Outfit',sans-serif", fontWeight: 600, fontSize: "13px", padding: "11px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px" }}>
              <span>Logga in med Bitbucket</span>
              <span style={{ fontSize: "11px", opacity: 0.7 }}>(öppnar webbläsaren)</span>
            </button>
          </div>
        )}

        {authState === "logged_in" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            <InfoBanner icon="✓" text="Inloggad som fredrik@ucr.se · UCR workspace · Senast synkad: 2 min sedan" color={t.successColor} bg={t.successBg} border={t.successBorder} />
            <div style={{ display: "flex", gap: "8px" }}>
              <button style={{ flex: 1, background: t.activeNavBg, border: `1px solid ${t.panelBorder}`, borderRadius: "6px", color: t.textMuted, fontFamily: "'Outfit',sans-serif", fontWeight: 600, fontSize: "12px", padding: "8px", cursor: "pointer" }}>🔄 Synka nu</button>
              <button onClick={() => setAuthState("logged_out")} style={{ flex: 1, background: t.activeNavBg, border: `1px solid ${t.panelBorder}`, borderRadius: "6px", color: t.textMuted, fontFamily: "'Outfit',sans-serif", fontWeight: 600, fontSize: "12px", padding: "8px", cursor: "pointer" }}>Logga ut</button>
            </div>
          </div>
        )}

        {authState === "cached" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            <InfoBanner icon="📦" text="Visar cachad katalog från 3 dagar sedan. Anslut till internet och logga in för att uppdatera." color={t.warnColor} bg={t.warnBg} border={t.warnBorder} />
            <button onClick={() => setAuthState("logged_in")} style={{ background: t.activeNavBg, border: `1px solid ${t.panelBorder}`, borderRadius: "6px", color: t.textMuted, fontFamily: "'Outfit',sans-serif", fontWeight: 600, fontSize: "12px", padding: "9px", cursor: "pointer" }}>
              Försök logga in igen
            </button>
          </div>
        )}

        {authState === "dev" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            <InfoBanner icon="🛠️" text="Dev-läge aktivt. Org-katalogen läses från lokal mapp istället för Bitbucket." color={t.infoColor} bg={t.infoBg} border={t.infoBorder} />
            <div style={{ display: "flex", gap: "8px" }}>
              <input defaultValue="C:\\ucr-claude-hub\\catalog" style={{ flex: 1, background: t.inputBg, border: `1px solid ${t.cardBorder}`, borderRadius: "6px", padding: "9px 12px", fontFamily: "'DM Mono',monospace", fontSize: "11px", color: t.codePath, outline: "none" }} />
              <button style={{ background: t.activeNavBg, border: `1px solid ${t.panelBorder}`, borderRadius: "6px", color: t.textMuted, fontFamily: "'Outfit',sans-serif", fontWeight: 600, fontSize: "12px", padding: "9px 12px", cursor: "pointer", flexShrink: 0 }}>Bläddra</button>
            </div>
            <button onClick={() => setAuthState("logged_out")} style={{ background: "none", border: `1px solid ${t.panelBorder}`, borderRadius: "6px", color: t.textDim, fontFamily: "'Outfit',sans-serif", fontSize: "12px", padding: "8px", cursor: "pointer" }}>
              Stäng av dev-läge
            </button>
          </div>
        )}
      </div>

      {/* ── Project folders ── */}
      <div>
        {sLabel("Projektkataloger · Lokal skanning")}

        <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginBottom: "16px" }}>
          {folders.length === 0 && (
            <div style={{ padding: "20px", textAlign: "center", color: t.emptyColor, fontSize: "13px", border: `1px dashed ${t.panelBorder}`, borderRadius: "8px" }}>
              Inga kataloger tillagda
            </div>
          )}
          {folders.map((folder) => (
            <div key={folder.id} style={{ background: t.cardBg, border: `1px solid ${folder.active ? t.cardBorder : t.panelBorder}`, borderRadius: "8px", padding: "11px 14px", display: "flex", alignItems: "center", gap: "10px", opacity: folder.active ? 1 : 0.55, transition: "opacity 0.15s" }}>
              <div onClick={() => toggleFolder(folder.id)} style={{ width: "32px", height: "18px", borderRadius: "9px", background: folder.active ? "#1E8449" : t.textDim, cursor: "pointer", position: "relative", flexShrink: 0, transition: "background 0.2s" }}>
                <div style={{ width: "12px", height: "12px", borderRadius: "50%", background: "white", position: "absolute", top: "3px", left: folder.active ? "17px" : "3px", transition: "left 0.2s" }} />
              </div>
              <span style={{ fontSize: "9px", fontFamily: "'DM Mono',monospace", padding: "1px 6px", borderRadius: "2px", background: folder.source === "wsl" ? t.wslBg : t.winBg, color: folder.source === "wsl" ? t.wslColor : t.winColor, border: `1px solid ${folder.source === "wsl" ? t.wslBorder : t.winBorder}` }}>
                {folder.source === "wsl" ? "WSL" : "Windows"}
              </span>
              <span style={{ fontFamily: "'DM Mono',monospace", fontSize: "11px", color: t.codePath, flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{folder.path}</span>
              <span style={{ fontSize: "11px", color: t.textDim, fontFamily: "'DM Mono',monospace", flexShrink: 0 }}>{folder.scanning ? "skannar…" : `${folder.found} funna`}</span>
              <button onClick={() => removeFolder(folder.id)} style={{ background: "none", border: "none", color: t.textDim, cursor: "pointer", fontSize: "15px", padding: "2px 4px", flexShrink: 0 }}>✕</button>
            </div>
          ))}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
          <div style={{ display: "flex", gap: "6px" }}>
            {(["windows", "wsl"] as const).map((src) => (
              <button key={src} onClick={() => setNewSource(src)} style={{ flex: 1, padding: "7px", borderRadius: "6px", cursor: "pointer", fontFamily: "'Outfit',sans-serif", fontSize: "12px", fontWeight: newSource === src ? 600 : 400, background: newSource === src ? (src === "wsl" ? t.wslBg : t.activeNavBg) : "none", color: newSource === src ? (src === "wsl" ? t.wslColor : t.text) : t.textMuted, border: `1px solid ${newSource === src ? (src === "wsl" ? t.wslBorder : t.activeNavBorder) : t.panelBorder}` }}>
                {src === "wsl" ? "WSL" : "Windows"}
              </button>
            ))}
          </div>
          <div style={{ display: "flex", gap: "8px" }}>
            <input value={newPath} onChange={(e) => setNewPath(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addFolder()}
              placeholder={newSource === "wsl" ? "\\\\wsl$\\Ubuntu\\home\\user\\repos" : "C:\\projekt"}
              style={{ flex: 1, background: t.inputBg, border: `1px solid ${t.cardBorder}`, borderRadius: "7px", padding: "9px 12px", fontFamily: "'DM Mono',monospace", fontSize: "12px", color: t.text, outline: "none" }} />
            <button onClick={addFolder} style={{ background: "#2A6496", border: "none", borderRadius: "7px", color: "white", fontFamily: "'Outfit',sans-serif", fontWeight: 600, fontSize: "12px", padding: "9px 16px", cursor: "pointer", flexShrink: 0 }}>
              + Lägg till
            </button>
          </div>
        </div>

        <div style={{ borderTop: `1px solid ${t.panelBorder}`, marginTop: "16px", paddingTop: "16px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontSize: "12px", color: t.textMuted }}>Senaste skanning: 2 min sedan</span>
          <button style={{ background: t.activeNavBg, border: `1px solid ${t.panelBorder}`, borderRadius: "6px", color: t.textMuted, fontFamily: "'Outfit',sans-serif", fontWeight: 600, fontSize: "12px", padding: "7px 14px", cursor: "pointer" }}>
            🔄 Skanna om
          </button>
        </div>
      </div>
    </div>
  );
}
