import { useState, useEffect } from "react";
import type { Skill, Hook, McpServer, AuthState, ProjectFolder } from "@/types";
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

const IS_TAURI = "__TAURI_INTERNALS__" in window;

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
  const [authState, setAuthState] = useState<AuthState>("logged_in");
  const [folders, setFolders] = useState<ProjectFolder[]>(mockProjectFolders);
  const [loading, setLoading] = useState(false);

  // In production (Tauri), we would invoke Rust commands here:
  // const orgItems = await invoke("fetch_org_catalog");
  // const localItems = await invoke("scan_directories", { folders });
  // For now we always return mock data.
  useEffect(() => {
    if (IS_TAURI) {
      // TODO: replace with real Tauri invoke calls
      setLoading(false);
    }
  }, []);

  const rescan = () => {
    setLoading(true);
    // TODO: await invoke("scan_directories", { folders })
    setTimeout(() => setLoading(false), 800);
  };

  return {
    orgSkills:      authState === "unconfigured" || authState === "logged_out" ? [] : mockOrgSkills,
    orgHooks:       authState === "unconfigured" || authState === "logged_out" ? [] : mockOrgHooks,
    orgMcp:         authState === "unconfigured" || authState === "logged_out" ? [] : mockOrgMcp,
    projectSkills:  mockProjectSkills,
    projectHooks:   [],
    projectMcp:     [],
    personalSkills: mockPersonalSkills,
    personalHooks:  mockPersonalHooks,
    personalMcp:    mockPersonalMcp,
    folders,
    authState,
    setAuthState,
    setFolders,
    rescan,
    loading,
  };
}
