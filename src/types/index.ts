// ── Category ──────────────────────────────────────────────────────────────────
export type Category =
  | "ETL"
  | "Register"
  | "Databas"
  | "Orkestrering"
  | "Frontend"
  | "Säkerhet"
  | "UX";

export const CATEGORY_COLORS: Record<Category, string> = {
  ETL:          "#2A6496",
  Register:     "#2E7D5E",
  Databas:      "#5C3D8F",
  Orkestrering: "#1A5276",
  Frontend:     "#784212",
  Säkerhet:     "#922B21",
  UX:           "#4A235A",
};

export const DEFAULT_COLOR = "#4a5568";

export function colorForCategory(category: string): string {
  return CATEGORY_COLORS[category as Category] ?? DEFAULT_COLOR;
}

// ── Scope ─────────────────────────────────────────────────────────────────────
export type Scope = "org" | "project" | "personal";

// ── Source ────────────────────────────────────────────────────────────────────
export type Source = "windows" | "wsl";

// ── Skill ─────────────────────────────────────────────────────────────────────
export interface Skill {
  id: string;
  type: "skill";
  name: string;
  description: string;
  category: Category | string;
  scope: Scope;
  icon: string;
  color: string;
  path: string;
  tags: string[];
  version?: string;
  author?: string;
  updatedAt?: string;
  // Project-specific
  project?: string;
  branch?: string;
  source?: Source;
  // For local copies – comparison with org version
  localVersion?: string;
  orgVersion?: string;
  hasUpdate?: boolean;
}

// ── Hook ──────────────────────────────────────────────────────────────────────
export type HookTrigger = "PreToolUse" | "PostToolUse" | "Stop" | "Start";

export interface Hook {
  id: string;
  type: "hook";
  hookType: HookTrigger;
  name: string;
  description: string;
  scope: Scope;
  icon: string;
  color: string;
  path: string;
  tags: string[];
  version?: string;
  author?: string;
  // Project-specific
  project?: string;
  branch?: string;
  source?: Source;
  hasUpdate?: boolean;
  localVersion?: string;
  orgVersion?: string;
}

// ── MCP Server ────────────────────────────────────────────────────────────────
export interface McpServer {
  id: string;
  type: "mcp";
  name: string;
  description: string;
  scope: Scope;
  icon: string;
  color: string;
  path: string;
  tags: string[];
  command?: string;
  source?: Source;
  project?: string;
  branch?: string;
}

// ── Union ─────────────────────────────────────────────────────────────────────
export type CatalogItem = Skill | Hook | McpServer;

// ── Auth ──────────────────────────────────────────────────────────────────────
export type AuthState =
  | "unconfigured"
  | "logged_out"
  | "logged_in"
  | "cached"
  | "dev";

// ── Project folder ────────────────────────────────────────────────────────────
export interface ProjectFolder {
  id: string;
  path: string;
  source: Source;
  found: number;
  active: boolean;
  scanning?: boolean;
}

// ── Diff line ─────────────────────────────────────────────────────────────────
export interface DiffLine {
  type: "add" | "rem" | "ctx";
  line: string;
}

// ── Tab ───────────────────────────────────────────────────────────────────────
export type Tab = "org" | "project" | "personal" | "settings";
