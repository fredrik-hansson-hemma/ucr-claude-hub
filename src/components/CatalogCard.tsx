import { useState } from "react";
import type { CatalogItem } from "@/types";
import type { Theme } from "@/theme";
import { Badge, SourceBadge, BranchBadge, UpdateBadge } from "./Badges";

interface Props {
  item: CatalogItem;
  selected: boolean;
  onClick: (item: CatalogItem) => void;
  t: Theme;
}

export function CatalogCard({ item, selected, onClick, t }: Props) {
  const [hovered, setHovered] = useState(false);
  const bg = selected ? t.cardBgSelected : hovered ? t.cardBgHover : t.cardBg;

  const subtitle =
    item.type === "hook" ? item.hookType :
    item.type === "mcp"  ? "MCP Server" :
    item.category;

  const hasUpdate = "hasUpdate" in item && item.hasUpdate;
  const source    = "source" in item ? item.source : undefined;
  const branch    = "branch" in item ? item.branch : undefined;

  return (
    <div
      onClick={() => onClick(item)}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        background: bg,
        border: `1px solid ${selected ? item.color + "66" : t.cardBorder}`,
        borderLeft: `3px solid ${item.color}`,
        borderRadius: "8px", padding: "14px 16px", cursor: "pointer",
        transition: "all 0.15s ease", display: "flex", flexDirection: "column", gap: "8px",
        boxShadow: selected ? `0 0 0 1px ${item.color}22` : "none",
      }}
    >
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "8px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <span style={{
            fontSize: "22px", width: "36px", height: "36px",
            display: "flex", alignItems: "center", justifyContent: "center",
            background: item.color + "18", borderRadius: "8px", flexShrink: 0,
          }}>
            {item.icon}
          </span>
          <div>
            <div style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 600, fontSize: "14px", color: t.text, lineHeight: 1.2 }}>
              {item.name}
            </div>
            <div style={{ fontSize: "11px", color: t.textMuted, fontFamily: "'DM Mono',monospace", marginTop: "2px" }}>
              {subtitle}
            </div>
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "4px", flexShrink: 0 }}>
          {source && <SourceBadge source={source} t={t} />}
          {branch && <BranchBadge branch={branch} t={t} />}
          {hasUpdate && <UpdateBadge t={t} />}
        </div>
      </div>
      <p style={{
        fontSize: "12px",
        color: t.textMuted,
        lineHeight: 1.5,
        margin: 0,
        fontFamily: "'Outfit',sans-serif",
        display: "-webkit-box",
        WebkitLineClamp: 2,
        WebkitBoxOrient: "vertical" as any,
        overflow: "hidden",
        textOverflow: "ellipsis"
      }}>
        {item.description}
      </p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "4px" }}>
        {item.tags.map((tag) => <Badge key={tag} label={tag} color={item.color} />)}
      </div>
    </div>
  );
}
