use serde::{Deserialize, Serialize};
use std::fs;
use std::path::{Path, PathBuf};

/// A discovered Claude component (skill, hook, or MCP config) found during directory scan.
#[derive(Debug, Serialize, Deserialize)]
pub struct DiscoveredComponent {
    pub component_type: String, // "skill" | "hook" | "mcp"
    pub name: String,
    pub path: String,
    pub project: Option<String>,
    pub branch: Option<String>,
    pub source: String, // "windows" | "wsl"
}

/// Scan a root directory recursively for .claude/ folders.
/// Returns all discovered components with their paths and git branch info.
// #[command] - DISABLED DUE TO MACRO DUPLICATION BUG
// #[command]
pub fn scan_directory(root_path: String, source: String) -> Result<Vec<DiscoveredComponent>, String> {
    let root = PathBuf::from(&root_path);
    if !root.exists() {
        return Err(format!("Katalogen finns inte: {}", root_path));
    }

    let mut results = Vec::new();
    scan_recursive(&root, &root, &source, &mut results);
    Ok(results)
}

fn scan_recursive(
    dir: &Path,
    root: &Path,
    source: &str,
    results: &mut Vec<DiscoveredComponent>,
) {
    let claude_dir = dir.join(".claude");
    if claude_dir.exists() {
        let project_name = dir
            .file_name()
            .and_then(|n| n.to_str())
            .map(|s| s.to_string());

        let branch = get_git_branch(dir);

        // Scan skills
        let skills_dir = claude_dir.join("skills");
        if skills_dir.exists() {
            if let Ok(entries) = fs::read_dir(&skills_dir) {
                for entry in entries.flatten() {
                    let skill_path = entry.path();
                    let skill_md = skill_path.join("SKILL.md");
                    if skill_md.exists() {
                        let name = entry
                            .file_name()
                            .to_str()
                            .unwrap_or("unknown")
                            .to_string();
                        results.push(DiscoveredComponent {
                            component_type: "skill".to_string(),
                            name,
                            path: skill_md.to_string_lossy().to_string(),
                            project: project_name.clone(),
                            branch: branch.clone(),
                            source: source.to_string(),
                        });
                    }
                }
            }
        }

        // Scan hooks
        let hooks_dir = claude_dir.join("hooks");
        if hooks_dir.exists() {
            if let Ok(entries) = fs::read_dir(&hooks_dir) {
                for entry in entries.flatten() {
                    let hook_path = entry.path();
                    if hook_path.is_dir() {
                        let name = entry
                            .file_name()
                            .to_str()
                            .unwrap_or("unknown")
                            .to_string();
                        results.push(DiscoveredComponent {
                            component_type: "hook".to_string(),
                            name,
                            path: hook_path.to_string_lossy().to_string(),
                            project: project_name.clone(),
                            branch: branch.clone(),
                            source: source.to_string(),
                        });
                    }
                }
            }
        }

        // Don't recurse into .claude/ itself
        return;
    }

    // Recurse into subdirectories (skip hidden dirs and node_modules)
    if let Ok(entries) = fs::read_dir(dir) {
        for entry in entries.flatten() {
            let path = entry.path();
            if path.is_dir() {
                let name = entry.file_name();
                let name_str = name.to_str().unwrap_or("");
                if !name_str.starts_with('.') && name_str != "node_modules" && name_str != "target" {
                    // Limit recursion depth to avoid scanning too deep
                    let depth = path.strip_prefix(root).map(|p| p.components().count()).unwrap_or(0);
                    if depth <= 4 {
                        scan_recursive(&path, root, source, results);
                    }
                }
            }
        }
    }
}

/// Get the current git branch for a directory.
fn get_git_branch(dir: &Path) -> Option<String> {
    let head_file = dir.join(".git").join("HEAD");
    if !head_file.exists() {
        // Try parent directories
        if let Some(parent) = dir.parent() {
            let parent_head = parent.join(".git").join("HEAD");
            if parent_head.exists() {
                return read_branch_from_head(&parent_head);
            }
        }
        return None;
    }
    read_branch_from_head(&head_file)
}

fn read_branch_from_head(head_file: &Path) -> Option<String> {
    let content = fs::read_to_string(head_file).ok()?;
    let content = content.trim();
    // Format: "ref: refs/heads/branch-name"
    if let Some(branch) = content.strip_prefix("ref: refs/heads/") {
        Some(branch.to_string())
    } else {
        // Detached HEAD – return short SHA
        Some(content.chars().take(7).collect())
    }
}

/// Detect available WSL distributions on Windows.
/// Returns a list of paths like \\wsl$\Ubuntu\home\<user>
// #[command] - DISABLED DUE TO MACRO DUPLICATION BUG
// #[command]
pub fn detect_wsl_homes() -> Vec<String> {
    let wsl_root = PathBuf::from(r"\\wsl$");
    if !wsl_root.exists() {
        return vec![];
    }

    let mut homes = Vec::new();

    if let Ok(distros) = fs::read_dir(&wsl_root) {
        for distro in distros.flatten() {
            let distro_path = distro.path();
            let home_dir = distro_path.join("home");
            if home_dir.exists() {
                if let Ok(users) = fs::read_dir(&home_dir) {
                    for user in users.flatten() {
                        let user_home = user.path();
                        if user_home.is_dir() {
                            homes.push(user_home.to_string_lossy().to_string());
                        }
                    }
                }
            }
        }
    }

    homes
}

/// Read and parse a SKILL.md file, returning its frontmatter as JSON.
// #[command] - DISABLED DUE TO MACRO DUPLICATION BUG
// #[command]
pub fn read_skill_md(path: String) -> Result<String, String> {
    let content = fs::read_to_string(&path)
        .map_err(|e| format!("Kunde inte läsa {}: {}", path, e))?;

    // Extract YAML frontmatter between --- delimiters
    if let Some(rest) = content.strip_prefix("---") {
        if let Some(end) = rest.find("\n---") {
            let frontmatter = &rest[..end];
            return Ok(frontmatter.to_string());
        }
    }

    Err(format!("Ingen frontmatter hittades i {}", path))
}

/// Read two SKILL.md files and return a simple line-by-line diff.
// #[command] - DISABLED DUE TO MACRO DUPLICATION BUG
// #[command]
pub fn diff_skill_files(local_path: String, org_path: String) -> Result<Vec<serde_json::Value>, String> {
    let local = fs::read_to_string(&local_path)
        .map_err(|e| format!("Kunde inte läsa lokal fil: {}", e))?;
    let org = fs::read_to_string(&org_path)
        .map_err(|e| format!("Kunde inte läsa UCR-fil: {}", e))?;

    let local_lines: Vec<&str> = local.lines().collect();
    let org_lines: Vec<&str> = org.lines().collect();

    let mut diff = Vec::new();

    // Very simple diff: mark lines only in one version
    // In production, replace with a proper diff algorithm (e.g. the `similar` crate)
    let max_lines = local_lines.len().max(org_lines.len());
    for i in 0..max_lines {
        match (local_lines.get(i), org_lines.get(i)) {
            (Some(l), Some(o)) if l == o => {
                diff.push(serde_json::json!({ "type": "ctx", "line": l }));
            }
            (Some(l), Some(o)) => {
                diff.push(serde_json::json!({ "type": "rem", "line": format!("- {}", l) }));
                diff.push(serde_json::json!({ "type": "add", "line": format!("+ {}", o) }));
            }
            (Some(l), None) => {
                diff.push(serde_json::json!({ "type": "rem", "line": format!("- {}", l) }));
            }
            (None, Some(o)) => {
                diff.push(serde_json::json!({ "type": "add", "line": format!("+ {}", o) }));
            }
            (None, None) => break,
        }
    }

    Ok(diff)
}

/// Copy a skill directory from source to destination.
// #[command] - DISABLED DUE TO MACRO DUPLICATION BUG
// #[command]
pub fn copy_skill(from_path: String, to_path: String) -> Result<(), String> {
    let src = PathBuf::from(&from_path);
    let dst = PathBuf::from(&to_path);

    if !src.exists() {
        return Err(format!("Källmapp finns inte: {}", from_path));
    }

    fs::create_dir_all(&dst)
        .map_err(|e| format!("Kunde inte skapa målmapp: {}", e))?;

    copy_dir_recursive(&src, &dst)
        .map_err(|e| format!("Kopiering misslyckades: {}", e))?;

    Ok(())
}

fn copy_dir_recursive(src: &Path, dst: &Path) -> std::io::Result<()> {
    for entry in fs::read_dir(src)? {
        let entry = entry?;
        let file_type = entry.file_type()?;
        let dst_path = dst.join(entry.file_name());
        if file_type.is_dir() {
            fs::create_dir_all(&dst_path)?;
            copy_dir_recursive(&entry.path(), &dst_path)?;
        } else {
            fs::copy(entry.path(), dst_path)?;
        }
    }
    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_opener::init())
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
