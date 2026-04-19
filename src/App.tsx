import { useState } from "react";
import type { CatalogItem, Tab } from "@/types";
import { useTheme } from "@/hooks/useTheme";
import { useCatalog } from "@/hooks/useCatalog";
import { Header } from "@/components/Header";
import { Sidebar } from "@/components/Sidebar";
import { CatalogCard } from "@/components/CatalogCard";
import { DetailPanel } from "@/components/DetailPanel";
import { SettingsPanel } from "@/components/SettingsPanel";
import { CopyModal } from "@/components/modals/CopyModal";
import { DiffModal } from "@/components/modals/DiffModal";
import { ContributeModal } from "@/components/modals/ContributeModal";
import { InfoBanner } from "@/components/Badges";

export default function App() {
  const { theme: t, isDark, toggle } = useTheme();
  const catalog = useCatalog();

  const [tab, setTab]                   = useState<Tab>("org");
  const [selected, setSelected]         = useState<CatalogItem | null>(null);
  const [categoryFilter, setFilter]     = useState("Alla");
  const [search, setSearch]             = useState("");
  const [copyItem, setCopyItem]         = useState<CatalogItem | null>(null);
  const [diffItem, setDiffItem]         = useState<CatalogItem | null>(null);
  const [contributeItem, setContribute] = useState<CatalogItem | null>(null);

  const orgAvailable = ["logged_in", "cached", "dev"].includes(catalog.authState);

  // Gather items for current tab
  const allForTab = (): CatalogItem[] => {
    if (tab === "org")      return [...catalog.orgSkills, ...catalog.orgHooks, ...catalog.orgMcp];
    if (tab === "project")  return [...catalog.projectSkills, ...catalog.projectHooks, ...catalog.projectMcp];
    if (tab === "personal") return [...catalog.personalSkills, ...catalog.personalHooks, ...catalog.personalMcp];
    return [];
  };

  const filtered = (items: CatalogItem[]): CatalogItem[] =>
    items.filter((item) => {
      const q = search.toLowerCase();
      const matchSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.tags.some((tag) => tag.toLowerCase().includes(q));
      const matchCat =
        categoryFilter === "Alla" ||
        (categoryFilter === "Skills" && item.type === "skill") ||
        (categoryFilter === "Hooks"  && item.type === "hook")  ||
        (categoryFilter === "MCP"    && item.type === "mcp")   ||
        ("category" in item && item.category === categoryFilter);
      return matchSearch && matchCat;
    });

  const display = filtered(allForTab());
  const skills  = display.filter((i) => i.type === "skill");
  const hooks   = display.filter((i) => i.type === "hook");
  const mcps    = display.filter((i) => i.type === "mcp");

  const orgTotal      = catalog.orgSkills.length + catalog.orgHooks.length + catalog.orgMcp.length;
  const projectTotal  = catalog.projectSkills.length + catalog.projectHooks.length + catalog.projectMcp.length;
  const personalTotal = catalog.personalSkills.length + catalog.personalHooks.length + catalog.personalMcp.length;

  const isSettings = tab === "settings";

  const Section = ({ title, items }: { title: string; items: CatalogItem[] }) => (
    <div style={{ width: "100%" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "12px" }}>
        <h3 style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 700, fontSize: "13px", color: t.textSubtle, textTransform: "uppercase", letterSpacing: "0.1em", margin: 0 }}>{title}</h3>
        <span style={{ background: t.activeNavBg, border: `1px solid ${t.panelBorder}`, borderRadius: "4px", padding: "1px 7px", fontSize: "11px", fontFamily: "'DM Mono',monospace", color: t.textSubtle }}>{items.length}</span>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: selected ? "1fr" : "repeat(auto-fill,minmax(280px,1fr))", gap: "10px", width: "100%" }}>
        {items.map((item) => (
          <CatalogCard key={item.id} item={item} selected={selected?.id === item.id} onClick={setSelected} t={t} />
        ))}
      </div>
    </div>
  );

  return (
    <div style={{ minHeight: "100vh", background: t.appBg, fontFamily: "'Outfit',sans-serif", display: "flex", flexDirection: "column" }}>

      {/* Modals */}
      {copyItem      && <CopyModal item={copyItem} folders={catalog.folders} onClose={() => setCopyItem(null)} t={t} />}
      {diffItem      && <DiffModal item={diffItem} onClose={() => setDiffItem(null)} t={t} />}
      {contributeItem && <ContributeModal item={contributeItem} onClose={() => setContribute(null)} t={t} />}

      <Header
        authState={catalog.authState}
        isDark={isDark}
        onToggleTheme={toggle}
        onOpenSettings={() => setTab("settings")}
        t={t}
      />

      <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>
        <Sidebar
          tab={tab}
          setTab={(newTab) => { setTab(newTab); setSelected(null); }}
          categoryFilter={categoryFilter}
          setCategoryFilter={setFilter}
          orgCount={orgTotal}
          projectCount={projectTotal}
          personalCount={personalTotal}
          authState={catalog.authState}
          t={t}
        />

        <div style={{ flex: 1, display: "flex", overflow: "hidden" }}>

          {/* Settings */}
          {isSettings ? (
            <div style={{ flex: 1, minHeight: 0, overflow: "auto", padding: "32px 40px", maxWidth: "660px" }}>
              <SettingsPanel
                authState={catalog.authState}
                setAuthState={catalog.setAuthState}
                folders={catalog.folders}
                setFolders={catalog.setFolders}
                rescan={catalog.rescan}
                t={t}
              />
            </div>
          ) : (
            <>
              {/* Catalog view */}
              <div style={{ flex: selected ? "0 0 420px" : 1, minHeight: 0, minWidth: 0, overflow: "auto", padding: "24px", display: "flex", flexDirection: "column", gap: "20px", paddingRight: "8px" }}>

                {/* Auth banners */}
                {tab === "org" && catalog.authState === "unconfigured" && (
                  <InfoBanner icon="⚙️" text="OAuth Consumer är inte konfigurerad. Konfigurera Bitbucket-anslutningen för att se UCR:s delade katalog." color={t.warnColor} bg={t.warnBg} border={t.warnBorder} action={() => setTab("settings")} actionLabel="Konfigurera →" />
                )}
                {tab === "org" && catalog.authState === "logged_out" && (
                  <InfoBanner icon="🔒" text="Logga in med Bitbucket för att hämta UCR:s delade katalog." color={t.infoColor} bg={t.infoBg} border={t.infoBorder} action={() => setTab("settings")} actionLabel="Logga in →" />
                )}
                {tab === "org" && catalog.authState === "cached" && (
                  <InfoBanner icon="📦" text="Visar cachad katalog · 3 dagar sedan." color={t.warnColor} bg={t.warnBg} border={t.warnBorder} action={() => setTab("settings")} actionLabel="Anslut →" />
                )}
                {tab === "org" && catalog.authState === "dev" && (
                  <InfoBanner icon="🛠️" text="Dev-läge · läser org-katalog från lokal mapp." color={t.infoColor} bg={t.infoBg} border={t.infoBorder} />
                )}
                {tab === "org" && catalog.orgError && (
                  <InfoBanner icon="⚠️" text={`Org-katalogen kunde inte läsas: ${catalog.orgError}`} color={t.warnColor} bg={t.warnBg} border={t.warnBorder} action={() => setTab("settings")} actionLabel="Inställningar →" />
                )}
                {tab === "project" && (
                  <InfoBanner icon="📁" text={`Skannar ${catalog.folders.filter((f) => f.active).length} katalog(er) · ${projectTotal} komponenter hittade`} color={t.textMuted} bg={t.activeNavBg} border={t.panelBorder} action={() => setTab("settings")} actionLabel="Hantera →" />
                )}

                {/* Search */}
                <div style={{ position: "relative" }}>
                  <span style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)", color: t.textDim, fontSize: "14px" }}>⌕</span>
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Sök skills, hooks, MCP, taggar..."
                    style={{ width: "100%", background: t.inputBg, border: `1px solid ${t.cardBorder}`, borderRadius: "8px", padding: "10px 14px 10px 36px", fontFamily: "'Outfit',sans-serif", fontSize: "13px", color: t.text, outline: "none", boxSizing: "border-box" }}
                  />
                </div>

                {catalog.loading && (
                  <div style={{ display: "flex", alignItems: "center", gap: "10px", padding: "8px 0", color: t.textMuted }}>
                    <span style={{ fontSize: "14px", animation: "spin 1s linear infinite", display: "inline-block" }}>⟳</span>
                    <span style={{ fontFamily: "'Outfit',sans-serif", fontSize: "13px" }}>Skannar...</span>
                  </div>
                )}

                {!catalog.loading && skills.length > 0 && <Section title="Skills" items={skills} />}
                {!catalog.loading && hooks.length  > 0 && <Section title="Hooks"  items={hooks}  />}
                {!catalog.loading && mcps.length   > 0 && <Section title="MCP Servrar" items={mcps} />}

                {!catalog.loading && display.length === 0 && (
                  <div style={{ textAlign: "center", padding: "60px 0", color: t.emptyColor }}>
                    <div style={{ fontSize: "32px", marginBottom: "12px" }}>◇</div>
                    <div style={{ fontFamily: "'Outfit',sans-serif", fontSize: "14px" }}>
                      {tab === "org" && !orgAvailable
                        ? "Anslut till Bitbucket för att se UCR:s delade katalog"
                        : "Inga komponenter matchade sökningen"}
                    </div>
                  </div>
                )}
              </div>

              {/* Detail panel */}
              {selected && (
                <div style={{ width: "340px", minHeight: 0, borderLeft: `1px solid ${t.panelBorder}`, padding: "24px", flexShrink: 0, overflow: "auto" }}>
                  <DetailPanel
                    item={selected}
                    onClose={() => setSelected(null)}
                    onCopy={setCopyItem}
                    onDiff={setDiffItem}
                    onContribute={setContribute}
                    t={t}
                  />
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@400;600;700&family=DM+Mono:wght@400;500&display=swap');
        * { box-sizing: border-box; }
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        ::-webkit-scrollbar { width: 8px; height: 8px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: ${t.scrollThumb}; border-radius: 4px; }
        ::-webkit-scrollbar-thumb:hover { background: ${t.scrollThumb}cc; }
        input::placeholder, textarea::placeholder { color: ${t.textDim}; }
        select option { background: ${t.inputBg}; color: ${t.text}; }
      `}</style>
    </div>
  );
}
