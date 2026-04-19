import type { Tab, AuthState } from "@/types";
import type { Theme } from "@/theme";

interface NavItem {
  id: Tab;
  label: string;
  icon: string;
  count: number;
  dimmed?: boolean;
}

interface Props {
  tab: Tab;
  setTab: (t: Tab) => void;
  categoryFilter: string;
  setCategoryFilter: (c: string) => void;
  orgCount: number;
  projectCount: number;
  personalCount: number;
  authState: AuthState;
  t: Theme;
}

export function Sidebar({
  tab, setTab, categoryFilter, setCategoryFilter,
  orgCount, projectCount, personalCount, authState, t,
}: Props) {
  const orgAvailable = ["logged_in", "cached", "dev"].includes(authState);
  const isSettings   = tab === "settings";

  const navItems: NavItem[] = [
    { id: "org",      label: "UCR Gemensamt",    icon: "🏛️", count: orgCount,      dimmed: !orgAvailable },
    { id: "project",  label: "Projekt",          icon: "📁", count: projectCount },
    { id: "personal", label: "Mina komponenter", icon: "👤", count: personalCount },
  ];

  const navBtn = (active: boolean, dimmed = false): React.CSSProperties => ({
    background: active ? t.activeNavBg : "none",
    border: `1px solid ${active ? t.activeNavBorder : "transparent"}`,
    borderRadius: "6px", padding: "10px 12px", cursor: "pointer",
    display: "flex", alignItems: "center", gap: "8px", width: "100%", textAlign: "left",
    opacity: dimmed ? 0.5 : 1,
  });

  const filterBtn = (active: boolean): React.CSSProperties => ({
    background: active ? t.activeNavBg : "none",
    border: "none", borderRadius: "5px", padding: "7px 12px",
    cursor: "pointer", width: "100%", textAlign: "left",
    fontSize: "12px", fontFamily: "'Outfit',sans-serif",
    color: active ? t.text : t.textSubtle, fontWeight: active ? 600 : 400,
  });

  const sectionLabel = (label: string) => (
    <div style={{ fontSize: "10px", color: t.textDim, fontFamily: "'DM Mono',monospace", textTransform: "uppercase", letterSpacing: "0.1em", padding: "0 4px", marginBottom: "8px" }}>
      {label}
    </div>
  );

  return (
    <div style={{ width: "200px", borderRight: `1px solid ${t.panelBorder}`, background: t.sidebarBg, padding: "20px 12px", display: "flex", flexDirection: "column", gap: "4px", flexShrink: 0 }}>

      {navItems.map((nav) => (
        <button key={nav.id} onClick={() => { setTab(nav.id); setCategoryFilter("Alla"); }} style={navBtn(tab === nav.id, nav.dimmed)}>
          <span style={{ fontSize: "14px" }}>{nav.icon}</span>
          <span style={{ fontSize: "13px", fontFamily: "'Outfit',sans-serif", fontWeight: tab === nav.id ? 600 : 400, color: tab === nav.id ? t.text : t.textMuted, flex: 1 }}>
            {nav.label}
          </span>
          <span style={{ fontSize: "10px", fontFamily: "'DM Mono',monospace", color: t.textDim }}>{nav.count}</span>
        </button>
      ))}

      {!isSettings && (
        <>
          <div style={{ borderTop: `1px solid ${t.panelBorder}`, marginTop: "12px", paddingTop: "16px" }}>
            {sectionLabel("Typ")}
            {["Alla", "Skills", "Hooks", "MCP"].map((cat) => (
              <button key={cat} onClick={() => setCategoryFilter(cat)} style={filterBtn(categoryFilter === cat)}>{cat}</button>
            ))}
          </div>

          {(tab === "org" || tab === "project") && (
            <div style={{ marginTop: "8px" }}>
              {sectionLabel("Kategori")}
              {["ETL", "Register", "Databas", "Orkestrering", "Frontend", "Säkerhet", "UX"].map((cat) => (
                <button key={cat} onClick={() => setCategoryFilter(cat)} style={filterBtn(categoryFilter === cat)}>{cat}</button>
              ))}
            </div>
          )}
        </>
      )}

      <div style={{ marginTop: "auto", paddingTop: "16px", borderTop: `1px solid ${t.panelBorder}` }}>
        <button onClick={() => setTab("settings")} style={navBtn(tab === "settings")}>
          <span style={{ fontSize: "14px" }}>⚙️</span>
          <span style={{ fontSize: "13px", fontFamily: "'Outfit',sans-serif", fontWeight: tab === "settings" ? 600 : 400, color: tab === "settings" ? t.text : t.textMuted }}>
            Inställningar
          </span>
          {(authState === "unconfigured" || authState === "logged_out") && (
            <span style={{ width: "7px", height: "7px", borderRadius: "50%", background: t.warnColor, flexShrink: 0 }} />
          )}
        </button>
      </div>
    </div>
  );
}
