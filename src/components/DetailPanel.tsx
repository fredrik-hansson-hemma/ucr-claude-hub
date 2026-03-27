import type { CatalogItem } from "@/types";
import type { Theme } from "@/theme";
import { Badge, SourceBadge, BranchBadge, InfoBanner } from "./Badges";

interface Props {
  item: CatalogItem;
  onClose: () => void;
  onCopy: (item: CatalogItem) => void;
  onDiff: (item: CatalogItem) => void;
  onContribute: (item: CatalogItem) => void;
  t: Theme;
}

export function DetailPanel({ item, onClose, onCopy, onDiff, onContribute, t }: Props) {
  const scopeLabel = { org: "UCR", project: "Projekt", personal: "Personlig" }[item.scope];
  const subtitle =
    item.type === "hook" ? `Hook · ${item.hookType}` :
    item.type === "mcp"  ? "MCP Server" :
    `Skill · ${item.category}`;

  const source      = "source" in item ? item.source : undefined;
  const branch      = "branch" in item ? item.branch : undefined;
  const project     = "project" in item ? item.project : undefined;
  const version     = "version" in item ? item.version : undefined;
  const updatedAt   = "updatedAt" in item ? item.updatedAt : undefined;
  const hasUpdate   = "hasUpdate" in item && item.hasUpdate;
  const orgVersion  = "orgVersion" in item ? item.orgVersion : undefined;
  const localVersion= "localVersion" in item ? item.localVersion : undefined;

  return (
    <div style={{
      background: t.detailBg, border: `1px solid ${t.panelBorder}`,
      borderLeft: `3px solid ${item.color}`, borderRadius: "10px",
      padding: "24px", display: "flex", flexDirection: "column", gap: "16px",
      height: "100%", boxSizing: "border-box", overflow: "auto",
    }}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div style={{ display: "flex", gap: "14px", alignItems: "center" }}>
          <span style={{
            fontSize: "32px", width: "52px", height: "52px",
            display: "flex", alignItems: "center", justifyContent: "center",
            background: item.color + "20", borderRadius: "12px",
          }}>
            {item.icon}
          </span>
          <div>
            <h2 style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 700, fontSize: "18px", color: t.text, margin: 0 }}>
              {item.name}
            </h2>
            <div style={{ fontSize: "12px", color: item.color, fontFamily: "'DM Mono',monospace", marginTop: "4px" }}>
              {subtitle} · {scopeLabel}
            </div>
          </div>
        </div>
        <button onClick={onClose} style={{ background: "none", border: "none", color: t.textSubtle, cursor: "pointer", fontSize: "18px", padding: "4px" }}>
          ✕
        </button>
      </div>

      {/* Branch */}
      {branch && (
        <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
          <BranchBadge branch={branch} t={t} />
          {project && <span style={{ fontSize: "11px", color: t.textDim, fontFamily: "'DM Mono',monospace" }}>i {project}</span>}
        </div>
      )}

      {/* Update banner */}
      {hasUpdate && orgVersion && localVersion && (
        <InfoBanner
          icon="↑"
          text={`Ny UCR-version tillgänglig (v${orgVersion}). Din kopia är v${localVersion}.`}
          color={t.warnColor} bg={t.warnBg} border={t.warnBorder}
        />
      )}

      {/* Description */}
      <p style={{ fontSize: "13px", color: t.textMuted, lineHeight: 1.7, fontFamily: "'Outfit',sans-serif", margin: 0 }}>
        {item.description}
      </p>

      {/* Path */}
      <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
        <div style={{ fontSize: "11px", color: t.textSubtle, fontFamily: "'DM Mono',monospace", textTransform: "uppercase", letterSpacing: "0.1em" }}>
          Sökväg
        </div>
        <div style={{
          background: t.cardBg, border: `1px solid ${t.panelBorder}`, borderRadius: "6px",
          padding: "9px 12px", fontFamily: "'DM Mono',monospace", fontSize: "11px",
          color: t.codePath, wordBreak: "break-all",
        }}>
          {item.path}
        </div>
      </div>

      {/* Version + date */}
      {(version || updatedAt) && (
        <div style={{ display: "flex", gap: "20px" }}>
          {version && (
            <div>
              <div style={{ fontSize: "10px", color: t.textDim, fontFamily: "'DM Mono',monospace", textTransform: "uppercase", letterSpacing: "0.08em" }}>Version</div>
              <div style={{ fontSize: "13px", color: t.text, fontFamily: "'DM Mono',monospace", marginTop: "3px" }}>v{version}</div>
            </div>
          )}
          {updatedAt && (
            <div>
              <div style={{ fontSize: "10px", color: t.textDim, fontFamily: "'DM Mono',monospace", textTransform: "uppercase", letterSpacing: "0.08em" }}>Uppdaterad</div>
              <div style={{ fontSize: "13px", color: t.text, fontFamily: "'DM Mono',monospace", marginTop: "3px" }}>{updatedAt}</div>
            </div>
          )}
        </div>
      )}

      {/* Tags */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
        {item.tags.map((tag) => <Badge key={tag} label={tag} color={item.color} />)}
        {source && <SourceBadge source={source} t={t} />}
      </div>

      {/* Actions */}
      <div style={{ marginTop: "auto", paddingTop: "16px", borderTop: `1px solid ${t.panelBorder}`, display: "flex", flexDirection: "column", gap: "8px" }}>
        {item.scope === "org" && (
          <>
            <ActionButton label="📋 Kopiera till min katalog..." color="#2A6496" onClick={() => onCopy(item)} />
            <ActionButton label="↗ Öppna i Bitbucket" color={t.textMuted} bg={t.activeNavBg} border={t.panelBorder} onClick={() => {}} />
          </>
        )}
        {(item.scope === "personal" || item.scope === "project") && (
          <>
            {hasUpdate && orgVersion && (
              <ActionButton label={`⟺ Jämför med UCR v${orgVersion}...`} color={t.warnColor} bg={t.warnBg} border={t.warnBorder} onClick={() => onDiff(item)} />
            )}
            <ActionButton label="🌿 Föreslå till UCR..." color={t.successColor} bg={t.successBg} border={t.successBorder} onClick={() => onContribute(item)} />
            <ActionButton label="↗ Öppna fil" color={t.textMuted} bg={t.activeNavBg} border={t.panelBorder} onClick={() => {}} />
          </>
        )}
      </div>
    </div>
  );
}

function ActionButton({
  label, color, bg, border, onClick,
}: {
  label: string; color: string; bg?: string; border?: string; onClick: () => void;
}) {
  return (
    <button onClick={onClick} style={{
      background: bg ?? color + "18",
      border: `1px solid ${border ?? color + "44"}`,
      borderRadius: "6px", color,
      fontFamily: "'Outfit',sans-serif", fontWeight: 600, fontSize: "13px",
      padding: "10px", cursor: "pointer", width: "100%", textAlign: "left",
    }}>
      {label}
    </button>
  );
}
