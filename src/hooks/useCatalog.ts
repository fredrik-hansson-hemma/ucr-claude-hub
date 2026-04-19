import { useState, useEffect, useRef } from "react";
import type { Skill, Hook, McpServer, AuthState, ProjectFolder, Scope } from "@/types";
import { colorForCategory } from "@/types";
import {
  mockOrgSkills,
  mockOrgHooks,
  mockOrgMcp,
  mockProjectSkills,
  mockPersonalSkills,
  mockPersonalHooks,
  mockPersonalMcp,
  mockProjectFolders,
} from "@/data/mock";

const IS_TAURI = typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

// ── Types from Rust ────────────────────────────────────────────────────────
interface DiscoveredComponent {
  component_type: "skill" | "hook" | "mcp";
  name: string;
  path: string;
  project?: string;
  branch?: string;
  source: "windows" | "wsl";
  description?: string;
  category?: string;
  tags: string[];
  version?: string;
  author?: string;
  hook_type?: string;
}

// ── Mapping Functions ──────────────────────────────────────────────────────
const CATEGORY_ICONS: Record<string, string> = {
  ETL: "⚙️",
  Register: "🏥",
  Databas: "🗄️",
  Orkestrering: "🔄",
  Frontend: "📊",
  Säkerhet: "🛡️",
  UX: "🎨",
};

function iconForCategory(cat: string): string {
  return CATEGORY_ICONS[cat] ?? "📄";
}

function isPersonalPath(c: DiscoveredComponent): boolean {
  // Components with a project set are project-level, even if inside a .claude folder
  if (c.project) return false;
  const p = c.path.toLowerCase();
  return p.includes("/.claude/") || p.includes("\\.claude\\");
}

function mapToSkill(component: DiscoveredComponent, scope: Scope): Skill {
  const c = component;
  return {
    id: `${scope}-skill-${c.path.replace(/[^a-z0-9]/gi, "-").toLowerCase()}`,
    type: "skill",
    name: c.name,
    description: c.description ?? "",
    category: (c.category ?? "ETL") as any,
    scope,
    icon: iconForCategory(c.category ?? ""),
    color: colorForCategory(c.category ?? ""),
    path: c.path,
    tags: c.tags,
    version: c.version,
    author: c.author,
    project: c.project,
    branch: c.branch,
    source: c.source,
  };
}

function mapToHook(component: DiscoveredComponent, scope: Scope): Hook {
  const c = component;
  return {
    id: `${scope}-hook-${c.path.replace(/[^a-z0-9]/gi, "-").toLowerCase()}`,
    type: "hook",
    hookType: (c.hook_type ?? "PreToolUse") as any,
    name: c.name,
    description: c.description ?? "",
    scope,
    icon: "🔧",
    color: colorForCategory("Säkerhet"),
    path: c.path,
    tags: c.tags,
    version: c.version,
    author: c.author,
    project: c.project,
    branch: c.branch,
    source: c.source,
  };
}

function updateFoundCounts(
  folders: ProjectFolder[],
  items: DiscoveredComponent[]
): ProjectFolder[] {
  return folders.map((f) => {
    const fp = f.path.toLowerCase();
    const count = items.filter((c) => c.path.toLowerCase().startsWith(fp)).length;
    return { ...f, found: count, scanning: false };
  });
}

interface CatalogData {
  orgSkills: Skill[];
  orgHooks: Hook[];
  orgMcp: McpServer[];
  projectSkills: Skill[];
  projectHooks: Hook[];
  projectMcp: McpServer[];
  personalSkills: Skill[];
  personalHooks: Hook[];
  personalMcp: McpServer[];
  folders: ProjectFolder[];
  authState: AuthState;
  setAuthState: (s: AuthState) => void;
  setFolders: (f: ProjectFolder[]) => void;
  rescan: () => void;
  loading: boolean;
  orgError: string | null;
}

export function useCatalog(): CatalogData {
  const [authState, setAuthStateValue] = useState<AuthState>(() => {
    try {
      const stored = localStorage.getItem("ucr_auth_state");
      if (stored) return stored as AuthState;
    } catch {}
    return "logged_in";
  });

  const setAuthState = (newState: AuthState) => {
    setAuthStateValue(newState);
    try { localStorage.setItem("ucr_auth_state", newState); } catch {}
  };

  const [folders, setFoldersState] = useState<ProjectFolder[]>(() => {
    try {
      const stored = localStorage.getItem("ucr_project_folders");
      if (stored) return JSON.parse(stored);
    } catch {}
    return mockProjectFolders;
  });

  // Persists to localStorage; use this for external folder changes (add/remove/toggle).
  const setFolders = (newFolders: ProjectFolder[]) => {
    setFoldersState(newFolders);
    try { localStorage.setItem("ucr_project_folders", JSON.stringify(newFolders)); } catch {}
  };

  const [loading, setLoading] = useState(false);
  const [tauriLoaded, setTauriLoaded] = useState(false);
  const [orgError, setOrgError] = useState<string | null>(null);
  const [invokeFunc, setInvokeFunc] = useState<((command: string, args?: Record<string, any>) => Promise<any>) | null>(null);
  const [orgComponents, setOrgComponents] = useState<DiscoveredComponent[]>([]);
  const [projectComponents, setProjectComponents] = useState<DiscoveredComponent[]>([]);
  const [personalComponents, setPersonalComponents] = useState<DiscoveredComponent[]>([]);

  // Ref so scan effects can read current folders without being re-triggered by count updates.
  const foldersRef = useRef(folders);
  useEffect(() => { foldersRef.current = folders; }, [folders]);

  useEffect(() => {
    if (!IS_TAURI) { setTauriLoaded(true); return; }

    import("@tauri-apps/api/core")
      .then((m) => setInvokeFunc(() => m.invoke))
      .catch(() => setTauriLoaded(true));
  }, []);

  // Runs once when invoke becomes available. Fetches org catalog and scans folders in parallel.
  useEffect(() => {
    if (!IS_TAURI) { setTauriLoaded(true); return; }
    if (!invokeFunc) return;

    setLoading(true);
    (async () => {
      try {
        const activeFolders = foldersRef.current
          .filter((f) => f.active)
          .map((f) => ({ path: f.path, source: f.source }));

        const [orgResult, localItems] = await Promise.allSettled([
          invokeFunc("fetch_org_catalog_cmd", { catalogPath: null }),
          activeFolders.length > 0
            ? invokeFunc("scan_directories_cmd", { folders: activeFolders })
            : Promise.resolve([]),
        ]);

        if (orgResult.status === "fulfilled") {
          setOrgComponents(orgResult.value ?? []);
          setOrgError(null);
        } else {
          setOrgError(String(orgResult.reason));
        }

        const items: DiscoveredComponent[] = localItems.status === "fulfilled" ? (localItems.value ?? []) : [];
        setProjectComponents(items.filter((c) => !isPersonalPath(c)));
        setPersonalComponents(items.filter((c) => isPersonalPath(c)));

        // Update found counts without triggering a new scan (setFoldersState, not setFolders)
        if (items.length > 0) {
          setFoldersState(updateFoundCounts(foldersRef.current, items));
        }
      } catch (err) {
        console.error("Tauri catalog load failed:", err);
      } finally {
        setLoading(false);
        setTauriLoaded(true);
      }
    })();
  }, [invokeFunc]); // eslint-disable-line react-hooks/exhaustive-deps

  const rescan = () => {
    if (!IS_TAURI || !invokeFunc) {
      setLoading(true);
      setTimeout(() => setLoading(false), 800);
      return;
    }

    setLoading(true);
    const activeFolders = foldersRef.current
      .filter((f) => f.active)
      .map((f) => ({ path: f.path, source: f.source }));

    Promise.allSettled([
      invokeFunc("fetch_org_catalog_cmd", { catalogPath: null }),
      activeFolders.length > 0
        ? invokeFunc("scan_directories_cmd", { folders: activeFolders })
        : Promise.resolve([]),
    ])
      .then(([orgResult, localResult]) => {
        if (orgResult.status === "fulfilled") {
          setOrgComponents(orgResult.value ?? []);
          setOrgError(null);
        } else {
          setOrgError(String(orgResult.reason));
        }
        const items: DiscoveredComponent[] = localResult.status === "fulfilled" ? (localResult.value ?? []) : [];
        setProjectComponents(items.filter((c) => !isPersonalPath(c)));
        setPersonalComponents(items.filter((c) => isPersonalPath(c)));
        if (items.length > 0) {
          setFoldersState(updateFoundCounts(foldersRef.current, items));
        }
      })
      .finally(() => setLoading(false));
  };

  const authBlocked = authState === "unconfigured" || authState === "logged_out";
  const useRealData = IS_TAURI && tauriLoaded && !authBlocked;

  return {
    orgSkills: useRealData
      ? orgComponents.filter((c) => c.component_type === "skill").map((c) => mapToSkill(c, "org"))
      : mockOrgSkills,
    orgHooks: useRealData
      ? orgComponents.filter((c) => c.component_type === "hook").map((c) => mapToHook(c, "org"))
      : mockOrgHooks,
    orgMcp: authBlocked ? [] : mockOrgMcp,
    projectSkills: useRealData
      ? projectComponents.filter((c) => c.component_type === "skill").map((c) => mapToSkill(c, "project"))
      : mockProjectSkills,
    projectHooks: useRealData
      ? projectComponents.filter((c) => c.component_type === "hook").map((c) => mapToHook(c, "project"))
      : [],
    projectMcp: [],
    personalSkills: useRealData
      ? personalComponents.filter((c) => c.component_type === "skill").map((c) => mapToSkill(c, "personal"))
      : mockPersonalSkills,
    personalHooks: useRealData
      ? personalComponents.filter((c) => c.component_type === "hook").map((c) => mapToHook(c, "personal"))
      : mockPersonalHooks,
    personalMcp: mockPersonalMcp,
    folders,
    authState,
    setAuthState,
    setFolders,
    rescan,
    loading,
    orgError,
  };
}
