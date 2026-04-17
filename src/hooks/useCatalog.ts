import { useState, useEffect } from "react";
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
console.log("IS_TAURI:", IS_TAURI);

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
  const p = c.path.toLowerCase();
  return p.includes("/.claude/") || p.includes("\\.claude\\");
}

function mapToSkill(component: DiscoveredComponent, scope: Scope): Skill {
  const c = component;
  return {
    id: `${scope}-skill-${c.name.toLowerCase().replace(/\s+/g, "-")}`,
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
    id: `${scope}-hook-${c.name.toLowerCase().replace(/\s+/g, "-")}`,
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
}

export function useCatalog(): CatalogData {
  // Load auth state from localStorage on mount
  const [authState, setAuthStateValue] = useState<AuthState>(() => {
    try {
      const stored = localStorage.getItem("ucr_auth_state");
      if (stored) {
        console.log("Loaded auth state from localStorage:", stored);
        return stored as AuthState;
      }
    } catch (err) {
      console.error("Failed to load auth state from localStorage:", err);
    }
    return "logged_in";
  });

  // Save auth state to localStorage whenever it changes
  const setAuthState = (newState: AuthState) => {
    console.log("Saving auth state to localStorage:", newState);
    setAuthStateValue(newState);
    try {
      localStorage.setItem("ucr_auth_state", newState);
    } catch (err) {
      console.error("Failed to save auth state to localStorage:", err);
    }
  };

  // Load folders from localStorage on mount
  const [folders, setFoldersState] = useState<ProjectFolder[]>(() => {
    try {
      const stored = localStorage.getItem("ucr_project_folders");
      if (stored) {
        console.log("Loaded folders from localStorage:", stored);
        return JSON.parse(stored);
      }
    } catch (err) {
      console.error("Failed to load folders from localStorage:", err);
    }
    return mockProjectFolders;
  });

  // Save folders to localStorage whenever they change
  const setFolders = (newFolders: ProjectFolder[]) => {
    console.log("Saving folders to localStorage:", newFolders);
    setFoldersState(newFolders);
    try {
      localStorage.setItem("ucr_project_folders", JSON.stringify(newFolders));
    } catch (err) {
      console.error("Failed to save folders to localStorage:", err);
    }
  };
  const [loading, setLoading] = useState(false);
  const [tauriLoaded, setTauriLoaded] = useState(false);
  const [invokeFunc, setInvokeFunc] = useState<((command: string, args?: Record<string, any>) => Promise<any>) | null>(null);
  const [orgComponents, setOrgComponents] = useState<DiscoveredComponent[]>([]);
  const [projectComponents, setProjectComponents] = useState<DiscoveredComponent[]>([]);
  const [personalComponents, setPersonalComponents] = useState<DiscoveredComponent[]>([]);

  // Initialize Tauri invoke function
  useEffect(() => {
    if (!IS_TAURI) {
      console.log("Not in Tauri environment");
      setTauriLoaded(true);
      return;
    }

    import("@tauri-apps/api/core")
      .then((m) => {
        console.log("Tauri invoke loaded");
        setInvokeFunc(() => m.invoke);
      })
      .catch((err) => {
        console.error("Failed to load Tauri invoke:", err);
        setTauriLoaded(true);
      });
  }, []);

  // Load data from Tauri once invoke is ready
  useEffect(() => {
    if (!IS_TAURI) {
      console.log("Not in Tauri, using mock data");
      setTauriLoaded(true);
      return;
    }

    if (!invokeFunc) {
      console.log("Invoke function not yet loaded");
      return;
    }

    console.log("Loading catalog data from Tauri...");
    setLoading(true);
    (async () => {
      try {
        console.log("Fetching org catalog...");
        const orgItems = await invokeFunc("fetch_org_catalog_cmd", { catalogPath: null });
        console.log("Org items:", orgItems);
        setOrgComponents(orgItems ?? []);

        // Scan project folders
        const activeFolders = folders
          .filter((f) => f.active)
          .map((f) => ({ path: f.path, source: f.source }));
        console.log("Active folders to scan:", activeFolders);

        if (activeFolders.length > 0) {
          const localItems = await invokeFunc("scan_directories_cmd", { folders: activeFolders });
          console.log("Local items from scan:", localItems);
          const items = localItems ?? [];
          const projectItems = items.filter((c: DiscoveredComponent) => !isPersonalPath(c));
          const personalItems = items.filter((c: DiscoveredComponent) => isPersonalPath(c));
          console.log("Project items:", projectItems);
          console.log("Personal items:", personalItems);
          setProjectComponents(projectItems);
          setPersonalComponents(personalItems);
        }
      } catch (err) {
        console.error("Tauri invoke failed:", err);
      } finally {
        setLoading(false);
        setTauriLoaded(true);
      }
    })();
  }, [invokeFunc, folders]);

  const rescan = () => {
    if (!IS_TAURI || !invokeFunc) {
      console.log("Rescan: not in Tauri environment or invoke not ready");
      setLoading(true);
      setTimeout(() => setLoading(false), 800);
      return;
    }

    console.log("Starting rescan...");
    setLoading(true);
    const activeFolders = folders
      .filter((f) => f.active)
      .map((f) => ({ path: f.path, source: f.source }));

    console.log("Rescan folders:", activeFolders);
    invokeFunc("scan_directories_cmd", { folders: activeFolders })
      .then((items: DiscoveredComponent[]) => {
        console.log("Rescan items:", items);
        items = items ?? [];
        const projectItems = items.filter((c) => !isPersonalPath(c));
        const personalItems = items.filter((c) => isPersonalPath(c));
        console.log("After rescan - project items:", projectItems);
        console.log("After rescan - personal items:", personalItems);
        setProjectComponents(projectItems);
        setPersonalComponents(personalItems);
      })
      .catch((err) => console.error("Rescan error:", err))
      .finally(() => setLoading(false));
  };

  // Use real data when available, fallback to mock
  const authBlocked = authState === "unconfigured" || authState === "logged_out";
  const useRealData = IS_TAURI && tauriLoaded && !authBlocked;

  if (tauriLoaded) {
    console.log("useCatalog state:", {
      IS_TAURI,
      tauriLoaded,
      authBlocked,
      useRealData,
      orgComponents: orgComponents.length,
      projectComponents: projectComponents.length,
      personalComponents: personalComponents.length,
    });
  }

  const result = {
    orgSkills: useRealData
      ? orgComponents
          .filter((c) => c.component_type === "skill")
          .map((c) => mapToSkill(c, "org"))
      : mockOrgSkills,
    orgHooks: useRealData
      ? orgComponents
          .filter((c) => c.component_type === "hook")
          .map((c) => mapToHook(c, "org"))
      : mockOrgHooks,
    orgMcp: authBlocked ? [] : mockOrgMcp,
    projectSkills: useRealData
      ? projectComponents
          .filter((c) => c.component_type === "skill")
          .map((c) => mapToSkill(c, "project"))
      : mockProjectSkills,
    projectHooks: useRealData
      ? projectComponents
          .filter((c) => c.component_type === "hook")
          .map((c) => mapToHook(c, "project"))
      : [],
    projectMcp: [],
    personalSkills: useRealData
      ? personalComponents
          .filter((c) => c.component_type === "skill")
          .map((c) => mapToSkill(c, "personal"))
      : mockPersonalSkills,
    personalHooks: useRealData
      ? personalComponents
          .filter((c) => c.component_type === "hook")
          .map((c) => mapToHook(c, "personal"))
      : mockPersonalHooks,
    personalMcp: mockPersonalMcp,
    folders,
    authState,
    setAuthState,
    setFolders,
    rescan,
    loading,
  };

  if (tauriLoaded && useRealData) {
    console.log("useCatalog returning:", {
      orgSkills: result.orgSkills.length,
      projectSkills: result.projectSkills.length,
      personalSkills: result.personalSkills.length,
    });
  }

  return result;
}
