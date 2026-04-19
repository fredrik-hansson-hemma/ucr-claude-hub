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
    // Frontmatter fields (populated from SKILL.md or README.md)
    pub description: Option<String>,
    pub category: Option<String>,
    pub tags: Vec<String>,
    pub version: Option<String>,
    pub author: Option<String>,
    pub hook_type: Option<String>, // "PreToolUse" | "PostToolUse" | "Stop" | "Start"
}

/// Parsed frontmatter from SKILL.md
#[derive(Debug, Default)]
struct SkillFrontmatter {
    name: Option<String>,
    description: Option<String>,
    category: Option<String>,
    tags: Vec<String>,
    version: Option<String>,
    author: Option<String>,
}

/// Strip outermost YAML quotes (single or double) from a value string.
fn strip_yaml_quotes(s: &str) -> String {
    let s = if let Some(inner) = s.strip_prefix('"').and_then(|s| s.strip_suffix('"')) {
        inner
    } else if let Some(inner) = s.strip_prefix('\'').and_then(|s| s.strip_suffix('\'')) {
        inner
    } else {
        s
    };
    s.to_string()
}

/// Parse YAML frontmatter from SKILL.md content
fn parse_frontmatter(content: &str) -> SkillFrontmatter {
    let mut result = SkillFrontmatter::default();

    // Extract text between first --- and second ---
    let content = if let Some(rest) = content.strip_prefix("---") {
        if let Some(end_idx) = rest.find("\n---") {
            &rest[..end_idx]
        } else {
            rest
        }
    } else {
        ""
    };

    for line in content.lines() {
        let line = line.trim();
        if let Some(after) = line.strip_prefix("name:") {
            result.name = Some(strip_yaml_quotes(after.trim()));
        } else if let Some(after) = line.strip_prefix("description:") {
            result.description = Some(strip_yaml_quotes(after.trim()));
        } else if let Some(after) = line.strip_prefix("category:") {
            result.category = Some(after.trim().to_string());
        } else if let Some(after) = line.strip_prefix("tags:") {
            // Format: [tag1, tag2] or ["tag1", "tag2"] or [tag1]
            let tags_str = after.trim();
            if let Some(inner) = tags_str.strip_prefix('[').and_then(|s| s.strip_suffix(']')) {
                result.tags = inner
                    .split(',')
                    .map(|t| strip_yaml_quotes(t.trim()))
                    .filter(|t| !t.is_empty())
                    .collect();
            }
        } else if let Some(after) = line.strip_prefix("version:") {
            result.version = Some(strip_yaml_quotes(after.trim()));
        } else if let Some(after) = line.strip_prefix("author:") {
            result.author = Some(after.trim().to_string());
        }
    }

    result
}

/// Parse hook type from README.md (looks for **Typ**: PreToolUse line)
fn parse_hook_type_from_readme(readme_path: &Path) -> Option<String> {
    let content = fs::read_to_string(readme_path).ok()?;
    for line in content.lines() {
        if let Some(after) = line.strip_prefix("**Typ**:") {
            let hook_type = after.trim().to_string();
            if !hook_type.is_empty() {
                return Some(hook_type);
            }
        }
    }
    None
}

/// Infer hook type from directory name if README doesn't specify it
fn infer_hook_type_from_name(name: &str) -> String {
    let lower = name.to_lowercase();
    if lower.starts_with("pre") || lower.contains("guard") {
        "PreToolUse".to_string()
    } else if lower.starts_with("post") || lower.contains("format") {
        "PostToolUse".to_string()
    } else if lower == "stop" || lower.contains("notify") {
        "Stop".to_string()
    } else {
        "PreToolUse".to_string()
    }
}

/// Get home directory from environment
fn get_home_dir() -> Option<String> {
    std::env::var("USERPROFILE")
        .or_else(|_| std::env::var("HOME"))
        .ok()
}

fn build_skill_component(
    skill_md: &Path,
    dir_name: &str,
    source: &str,
    project: Option<String>,
    branch: Option<String>,
) -> DiscoveredComponent {
    let mut name = dir_name.to_string();
    let mut description = None;
    let mut category = None;
    let mut tags = vec![];
    let mut version = None;
    let mut author = None;

    if let Ok(content) = fs::read_to_string(skill_md) {
        let fm = parse_frontmatter(&content);
        if let Some(n) = fm.name { name = n; }
        description = fm.description;
        category = fm.category;
        tags = fm.tags;
        version = fm.version;
        author = fm.author;
    }

    DiscoveredComponent {
        component_type: "skill".to_string(),
        name,
        path: skill_md.to_string_lossy().to_string(),
        project,
        branch,
        source: source.to_string(),
        description,
        category,
        tags,
        version,
        author,
        hook_type: None,
    }
}

fn build_hook_component(
    hook_path: &Path,
    name: String,
    source: &str,
    project: Option<String>,
    branch: Option<String>,
) -> DiscoveredComponent {
    let readme_path = hook_path.join("README.md");
    let hook_type = parse_hook_type_from_readme(&readme_path)
        .unwrap_or_else(|| infer_hook_type_from_name(&name));

    DiscoveredComponent {
        component_type: "hook".to_string(),
        name,
        path: hook_path.to_string_lossy().to_string(),
        project,
        branch,
        source: source.to_string(),
        description: None,
        category: None,
        tags: vec![],
        version: None,
        author: None,
        hook_type: Some(hook_type),
    }
}

/// Scan a root directory recursively for .claude/ folders.
/// Returns all discovered components with their paths and git branch info.
fn scan_directory_inner(root_path: &str, source: &str) -> Result<Vec<DiscoveredComponent>, String> {
    let root = PathBuf::from(root_path);
    if !root.exists() {
        return Err(format!("Katalogen finns inte: {}", root_path));
    }

    let mut results = Vec::new();

    // Check if root itself is a .claude directory
    let is_claude_dir = root.file_name().and_then(|n| n.to_str()).map(|s| s == ".claude").unwrap_or(false);

    if is_claude_dir {
        // Special case: root is .claude itself, scan skills and hooks directly
        let skills_dir = root.join("skills");
        if skills_dir.exists() {
            if let Ok(entries) = fs::read_dir(&skills_dir) {
                for entry in entries.flatten() {
                    let skill_md = entry.path().join("SKILL.md");
                    if skill_md.exists() {
                        let dir_name = entry.file_name().to_str().unwrap_or("unknown").to_string();
                        results.push(build_skill_component(&skill_md, &dir_name, source, None, None));
                    }
                }
            }
        }

        let hooks_dir = root.join("hooks");
        if hooks_dir.exists() {
            if let Ok(entries) = fs::read_dir(&hooks_dir) {
                for entry in entries.flatten() {
                    let hook_path = entry.path();
                    if hook_path.is_dir() {
                        let name = entry.file_name().to_str().unwrap_or("unknown").to_string();
                        results.push(build_hook_component(&hook_path, name, source, None, None));
                    }
                }
            }
        }
    } else {
        // Normal case: search for .claude subdirectories
        scan_recursive(&root, &root, source, &mut results);
    }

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

        let skills_dir = claude_dir.join("skills");
        if skills_dir.exists() {
            if let Ok(entries) = fs::read_dir(&skills_dir) {
                for entry in entries.flatten() {
                    let skill_md = entry.path().join("SKILL.md");
                    if skill_md.exists() {
                        let dir_name = entry.file_name().to_str().unwrap_or("unknown").to_string();
                        results.push(build_skill_component(
                            &skill_md, &dir_name, source,
                            project_name.clone(), branch.clone(),
                        ));
                    }
                }
            }
        }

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

                        results.push(build_hook_component(
                            &hook_path, name, source,
                            project_name.clone(), branch.clone(),
                        ));
                    }
                }
            }
        }
    }

    // Recurse into subdirectories (skip hidden dirs, node_modules, symlinks, etc.)
    if let Ok(entries) = fs::read_dir(dir) {
        for entry in entries.flatten() {
            let file_type = match entry.file_type() {
                Ok(ft) => ft,
                Err(_) => continue,
            };
            // Skip symlinks to avoid loops (common in WSL paths)
            if file_type.is_symlink() { continue; }
            if !file_type.is_dir() { continue; }

            let path = entry.path();
            let name = entry.file_name();
            let name_str = name.to_str().unwrap_or("");

            let should_skip = (name_str.starts_with(".") && name_str != ".claude")
                || name_str == "node_modules"
                || name_str == "target"
                || name_str == "dist"
                || name_str == "build"
                || name_str == "__pycache__"
                || name_str == ".venv"
                || name_str == "venv";

            if !should_skip {
                let depth = path.strip_prefix(root).map(|p| p.components().count()).unwrap_or(0);
                if depth <= 6 {
                    scan_recursive(&path, root, source, results);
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
#[allow(dead_code)]
fn detect_wsl_homes() -> Vec<String> {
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
#[allow(dead_code)]
fn read_skill_md(path: String) -> Result<String, String> {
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
/// NOTE: This is a placeholder that pairs lines by index — it produces incorrect
/// results when lines are inserted or deleted. Replace with the `similar` crate before shipping.
#[allow(dead_code)]
fn diff_skill_files(local_path: String, org_path: String) -> Result<Vec<serde_json::Value>, String> {
    let local = fs::read_to_string(&local_path)
        .map_err(|e| format!("Kunde inte läsa lokal fil: {}", e))?;
    let org = fs::read_to_string(&org_path)
        .map_err(|e| format!("Kunde inte läsa UCR-fil: {}", e))?;

    let local_lines: Vec<&str> = local.lines().collect();
    let org_lines: Vec<&str> = org.lines().collect();

    let mut diff = Vec::new();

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
#[allow(dead_code)]
fn copy_skill(from_path: String, to_path: String) -> Result<(), String> {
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

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_scan_directory_finds_skills() {
        // Create temporary test directory structure
        let temp_dir = std::env::temp_dir().join("test_claude_scan");
        let _ = std::fs::remove_dir_all(&temp_dir);
        std::fs::create_dir_all(&temp_dir).expect("Failed to create temp dir");

        // Create .claude/skills/test-skill/SKILL.md
        let skill_dir = temp_dir.join(".claude/skills/test-skill");
        std::fs::create_dir_all(&skill_dir).expect("Failed to create skill dir");

        let skill_content = r#"---
name: Test Skill
description: A test skill for verification
category: ETL
tags: [test, verification]
version: 1.0.0
author: Test
---

# Test Skill

This is a test skill.
"#;
        std::fs::write(skill_dir.join("SKILL.md"), skill_content)
            .expect("Failed to write SKILL.md");

        // Scan the directory
        let result = scan_directory_inner(temp_dir.to_str().unwrap(), "windows");

        // Verify the result
        assert!(result.is_ok(), "Scan should succeed");
        let components = result.unwrap();
        assert!(!components.is_empty(), "Should find at least one component");

        let skill = components.iter().find(|c| c.component_type == "skill");
        assert!(skill.is_some(), "Should find the skill component");

        if let Some(s) = skill {
            assert_eq!(s.name, "Test Skill", "Skill name should match frontmatter");
            assert_eq!(s.description, Some("A test skill for verification".to_string()));
            assert_eq!(s.category, Some("ETL".to_string()));
            assert_eq!(s.tags, vec!["test", "verification"]);
        }

        // Cleanup
        let _ = std::fs::remove_dir_all(&temp_dir);
    }

    #[test]
    fn test_parse_frontmatter_full() {
        let content = "---\nname: My Skill\ndescription: Does things\ncategory: ETL\ntags: [SAS, Python]\nversion: 1.2.3\nauthor: UCR\n---\n# body";
        let fm = parse_frontmatter(content);
        assert_eq!(fm.name, Some("My Skill".to_string()));
        assert_eq!(fm.description, Some("Does things".to_string()));
        assert_eq!(fm.category, Some("ETL".to_string()));
        assert_eq!(fm.tags, vec!["SAS", "Python"]);
        assert_eq!(fm.version, Some("1.2.3".to_string()));
        assert_eq!(fm.author, Some("UCR".to_string()));
    }

    #[test]
    fn test_parse_frontmatter_quoted_tags() {
        let content = "---\ntags: [\"SAS\", \"Python\"]\n---";
        let fm = parse_frontmatter(content);
        assert_eq!(fm.tags, vec!["SAS", "Python"], "Quoted tags should be stripped of quotes");
    }

    #[test]
    fn test_strip_yaml_quotes() {
        assert_eq!(strip_yaml_quotes("\"foo\""), "foo");
        assert_eq!(strip_yaml_quotes("'foo'"), "foo");
        assert_eq!(strip_yaml_quotes("foo"), "foo");
        assert_eq!(strip_yaml_quotes("\"foo"), "\"foo"); // unmatched quote kept as-is
    }

    #[test]
    fn test_parse_frontmatter_empty_tags() {
        let content = "---\nname: Skill\ntags: []\n---";
        let fm = parse_frontmatter(content);
        assert!(fm.tags.is_empty());
    }

    #[test]
    fn test_parse_frontmatter_no_delimiters() {
        // Content without --- delimiters returns all-None struct
        let fm = parse_frontmatter("# Just a heading\nNo frontmatter here.");
        assert!(fm.name.is_none());
        assert!(fm.tags.is_empty());
    }

    #[test]
    fn test_parse_frontmatter_quoted_name() {
        let content = "---\nname: \"Quoted Name\"\n---";
        let fm = parse_frontmatter(content);
        assert_eq!(fm.name, Some("Quoted Name".to_string()));
    }

    #[test]
    fn test_infer_hook_type_from_name() {
        assert_eq!(infer_hook_type_from_name("pre-tool"), "PreToolUse");
        assert_eq!(infer_hook_type_from_name("command-guard"), "PreToolUse");
        assert_eq!(infer_hook_type_from_name("post-format"), "PostToolUse");
        assert_eq!(infer_hook_type_from_name("sas-log-formatter"), "PostToolUse");
        assert_eq!(infer_hook_type_from_name("stop"), "Stop");
        assert_eq!(infer_hook_type_from_name("slack-notify"), "Stop");
        assert_eq!(infer_hook_type_from_name("unknown-hook"), "PreToolUse");
    }

    #[test]
    fn test_parse_hook_type_from_readme() {
        let temp_dir = std::env::temp_dir().join("test_hook_type");
        let _ = std::fs::remove_dir_all(&temp_dir);
        std::fs::create_dir_all(&temp_dir).expect("create temp dir");

        let readme = temp_dir.join("README.md");
        std::fs::write(&readme, "# Hook\n\n**Typ**: PostToolUse\n\nDescription.").unwrap();
        assert_eq!(parse_hook_type_from_readme(&readme), Some("PostToolUse".to_string()));

        // Missing Typ line → None
        std::fs::write(&readme, "# Hook\n\nNo type here.").unwrap();
        assert_eq!(parse_hook_type_from_readme(&readme), None);

        // Missing file → None
        let missing = temp_dir.join("MISSING.md");
        assert_eq!(parse_hook_type_from_readme(&missing), None);

        let _ = std::fs::remove_dir_all(&temp_dir);
    }

    #[test]
    fn test_scan_directory_inner_is_claude_root() {
        let temp_dir = std::env::temp_dir().join("test_claude_root");
        let _ = std::fs::remove_dir_all(&temp_dir);

        // Structure: temp_dir/ is a .claude dir itself (named differently for test)
        // We simulate by creating skills/ and hooks/ directly under temp_dir
        let skills_dir = temp_dir.join("skills").join("my-skill");
        std::fs::create_dir_all(&skills_dir).unwrap();
        std::fs::write(skills_dir.join("SKILL.md"), "---\nname: Root Skill\n---").unwrap();

        // Rename temp_dir to a .claude-named path is tricky on Windows; instead
        // test the is_claude_dir branch by naming the dir .claude
        let claude_path = std::env::temp_dir().join(".claude-test-root");
        let _ = std::fs::remove_dir_all(&claude_path);
        let _ = std::fs::rename(&temp_dir, &claude_path);

        // Skip if rename failed (happens on some Windows systems across drives)
        if !claude_path.exists() { return; }

        // We can't easily name it ".claude" in temp, so test via the inner logic
        // by creating a real .claude dir
        let real_claude = std::env::temp_dir().join(".claude-unit-test");
        let _ = std::fs::remove_dir_all(&real_claude);
        let skill_in_claude = real_claude.join("skills").join("unit-skill");
        std::fs::create_dir_all(&skill_in_claude).unwrap();
        std::fs::write(skill_in_claude.join("SKILL.md"), "---\nname: Unit Skill\ntags: []\n---").unwrap();

        // scan_directory_inner detects .claude root by name — use a dir literally named ".claude"
        let dot_claude = std::env::temp_dir().join(".claude");
        let need_cleanup = !dot_claude.exists();
        if need_cleanup {
            let _ = std::fs::create_dir_all(dot_claude.join("skills").join("unit-skill"));
            let _ = std::fs::write(dot_claude.join("skills").join("unit-skill").join("SKILL.md"),
                "---\nname: Dot Claude Skill\ntags: []\n---");
        }
        if dot_claude.exists() {
            let result = scan_directory_inner(dot_claude.to_str().unwrap(), "windows");
            assert!(result.is_ok());
            let items = result.unwrap();
            assert!(items.iter().any(|c| c.component_type == "skill"), "Should find skills in .claude root");
        }

        let _ = std::fs::remove_dir_all(&claude_path);
        let _ = std::fs::remove_dir_all(&real_claude);
    }

    #[test]
    fn test_scan_directory_inner_missing_path() {
        let result = scan_directory_inner("C:\\this\\path\\does\\not\\exist\\xyz123", "windows");
        assert!(result.is_err(), "Should return Err for missing path");
    }

    #[test]
    fn test_scan_directories_deduplication() {
        // If the same path appears from two sources, it should appear only once
        let temp_dir = std::env::temp_dir().join("test_dedup_scan");
        let _ = std::fs::remove_dir_all(&temp_dir);
        let skill_dir = temp_dir.join(".claude").join("skills").join("dup-skill");
        std::fs::create_dir_all(&skill_dir).unwrap();
        std::fs::write(skill_dir.join("SKILL.md"), "---\nname: Dup Skill\ntags: []\n---").unwrap();

        // Scan the same directory twice via different FolderInput entries
        let folders = vec![
            FolderInput { path: temp_dir.to_str().unwrap().to_string(), source: "windows".to_string() },
            FolderInput { path: temp_dir.to_str().unwrap().to_string(), source: "windows".to_string() },
        ];
        let result = scan_directories(folders).unwrap();
        let dups: Vec<_> = result.iter().filter(|c| c.name == "Dup Skill").collect();
        assert_eq!(dups.len(), 1, "Duplicate paths should be deduplicated");

        let _ = std::fs::remove_dir_all(&temp_dir);
    }

    #[test]
    fn test_fetch_org_catalog_missing_catalog() {
        // Passing a non-existent path should return Err
        let result = fetch_org_catalog(Some("/no/such/catalog/path/xyz".to_string()));
        assert!(result.is_err(), "Should return Err for missing catalog path");
    }

    #[test]
    fn test_fetch_org_catalog_with_explicit_path() {
        // Create a minimal catalog structure in temp
        let temp_dir = std::env::temp_dir().join("test_org_catalog");
        let _ = std::fs::remove_dir_all(&temp_dir);
        let skill_dir = temp_dir.join("skills").join("test-skill");
        std::fs::create_dir_all(&skill_dir).unwrap();
        std::fs::write(skill_dir.join("SKILL.md"), "---\nname: Org Skill\ncategory: ETL\ntags: []\n---").unwrap();

        let result = fetch_org_catalog(Some(temp_dir.to_str().unwrap().to_string()));
        assert!(result.is_ok());
        let items = result.unwrap();
        assert!(items.iter().any(|c| c.name == "Org Skill"), "Should find the org skill");

        let _ = std::fs::remove_dir_all(&temp_dir);
    }

    #[test]
    #[ignore = "machine-specific: requires C:\\Users\\freha296\\.claude to exist"]
    fn test_scan_real_directory() {
        // Test with real user directory if it exists
        let home = std::env::var("USERPROFILE").unwrap_or_else(|_| "C:\\Users\\freha296".to_string());
        let claude_dir = std::path::PathBuf::from(&home).join(".claude");

        if claude_dir.exists() {
            let result = scan_directory_inner(claude_dir.to_str().unwrap(), "windows");

            if result.is_ok() {
                let components = result.unwrap();
                println!("Found {} components in {}", components.len(), claude_dir.display());
                for (i, c) in components.iter().enumerate() {
                    if i < 10 {  // Print first 10
                        println!("  - {} ({}): {}", c.name, c.component_type, c.path);
                    }
                }
                if components.len() > 10 {
                    println!("  ... and {} more", components.len() - 10);
                }
            } else {
                println!("Scan failed: {:?}", result);
            }
        } else {
            println!("Directory not found: {}", claude_dir.display());
        }
    }

    #[test]
    #[ignore = "machine-specific: requires catalog/ relative to cwd"]
    fn test_fetch_org_catalog_command() {
        // Test the fetch_org_catalog command
        let result = fetch_org_catalog(None);

        match result {
            Ok(components) => {
                println!("\n=== fetch_org_catalog command test ===");
                println!("Found {} org components", components.len());

                let skills: Vec<_> = components.iter()
                    .filter(|c| c.component_type == "skill")
                    .collect();
                let hooks: Vec<_> = components.iter()
                    .filter(|c| c.component_type == "hook")
                    .collect();

                println!("  Org Skills: {}", skills.len());
                println!("  Org Hooks: {}", hooks.len());

                if skills.len() > 0 {
                    println!("\n  First 5 org skills:");
                    for (i, s) in skills.iter().take(5).enumerate() {
                        println!("    {}. {}", i + 1, s.name);
                    }
                }

                // Assert we found org skills
                assert!(skills.len() > 0, "Should find organization skills from catalog/");

                println!("\n  Test PASSED: Found organization skills");
            }
            Err(e) => {
                panic!("fetch_org_catalog failed: {}", e);
            }
        }
    }

    #[test]
    #[ignore = "machine-specific: requires C:\\Projekt and C:\\Users\\freha296\\.claude"]
    fn test_scan_directories_command() {
        // Test the public command directly
        let folders = vec![
            FolderInput {
                path: "C:\\Projekt".to_string(),
                source: "windows".to_string(),
            },
            FolderInput {
                path: "C:\\Users\\freha296\\.claude".to_string(),
                source: "windows".to_string(),
            },
        ];

        let result = scan_directories(folders);

        match result {
            Ok(components) => {
                println!("\n=== scan_directories command test ===");
                println!("Found {} total components", components.len());

                let skills: Vec<_> = components.iter()
                    .filter(|c| c.component_type == "skill")
                    .collect();
                let hooks: Vec<_> = components.iter()
                    .filter(|c| c.component_type == "hook")
                    .collect();

                println!("  Skills: {}", skills.len());
                println!("  Hooks: {}", hooks.len());

                // Check for specific expected skills
                let sas_migration = skills.iter().find(|s| s.name == "SAS Migration");
                let browse = skills.iter().find(|s| s.name == "browse" || s.name.contains("browse"));

                println!("\n  Expected skills found:");
                println!("    - SAS Migration: {}", sas_migration.is_some());
                println!("    - browse/similar: {}", browse.is_some());

                // Assert we found skills from both locations
                assert!(skills.len() > 0, "Should find at least some skills");
                assert!(skills.iter().any(|s| s.path.contains("spact")), "Should find SAS/spact skills");

                println!("\n  Test PASSED: Found skills from multiple sources");
            }
            Err(e) => {
                panic!("scan_directories failed: {}", e);
            }
        }
    }

    #[test]
    #[ignore = "machine-specific: requires C:\\Projekt"]
    fn test_scan_projekt_directory() {
        // Test scanning C:\Projekt which should find nested .claude/skills directories
        let projekt_dir = "C:\\Projekt";
        let path = std::path::Path::new(projekt_dir);

        if !path.exists() {
            println!(".Projekt directory not found: {}", projekt_dir);
            return;
        }

        let result = scan_directory_inner(projekt_dir, "windows");

        if result.is_ok() {
            let components = result.unwrap();
            println!("\n=== Scanning {} ===", projekt_dir);
            println!("Found {} components total", components.len());

            let skills: Vec<_> = components.iter()
                .filter(|c| c.component_type == "skill")
                .collect();
            let hooks: Vec<_> = components.iter()
                .filter(|c| c.component_type == "hook")
                .collect();

            println!("  Skills: {}", skills.len());
            println!("  Hooks: {}", hooks.len());

            // Look for the SAS/spact skills
            let sas_skills: Vec<_> = skills.iter()
                .filter(|s| s.path.contains("spact"))
                .collect();

            println!("\n  SAS/spact skills found: {}", sas_skills.len());
            for s in &sas_skills {
                println!("    - {}: {}", s.name, s.path);
            }

            // All skills
            if skills.len() > 0 {
                println!("\n  First 10 skills:");
                for (i, s) in skills.iter().enumerate() {
                    if i < 10 {
                        println!("    - {}: {}", s.name, s.path);
                    }
                }
            }
        } else {
            println!("Scan error: {:?}", result);
        }
    }

    #[test]
    #[ignore = "machine-specific: requires C:\\Users\\freha296\\.claude"]
    fn test_scan_skills_directory() {
        // Directly test the .claude directory (which contains skills/)
        let claude_dir = "C:\\Users\\freha296\\.claude";
        let path = std::path::Path::new(claude_dir);

        if !path.exists() {
            println!(".claude directory not found: {}", claude_dir);
            return;
        }

        let result = scan_directory_inner(claude_dir, "windows");

        if result.is_ok() {
            let components = result.unwrap();
            println!("\n=== Scanning {} ===", claude_dir);
            println!("Found {} components", components.len());

            let skills: Vec<_> = components.iter()
                .filter(|c| c.component_type == "skill")
                .collect();
            let hooks: Vec<_> = components.iter()
                .filter(|c| c.component_type == "hook")
                .collect();

            println!("  Skills: {}", skills.len());
            println!("  Hooks: {}", hooks.len());

            for (i, s) in skills.iter().enumerate() {
                if i < 5 {
                    println!("    - {}: {}", s.name, s.path);
                }
            }
            if skills.len() > 5 {
                println!("    ... and {} more skills", skills.len() - 5);
            }
        } else {
            println!("Scan error: {:?}", result);
        }
    }

    #[test]
    #[ignore = "machine-specific: requires C:\\Projekt and C:\\Users\\freha296\\.claude"]
    fn test_full_integration_workflow() {
        // This test simulates the complete frontend workflow:
        // 1. Fetch org catalog (skills, hooks from catalog/)
        // 2. Scan project directories (C:\Projekt, C:\Users\freha296\.claude)
        // 3. Filter and categorize the results

        println!("\n=== FULL INTEGRATION TEST ===");

        // Step 1: Fetch org catalog
        println!("\nStep 1: Fetching org catalog...");
        let org_result = fetch_org_catalog(None);
        assert!(org_result.is_ok(), "fetch_org_catalog should succeed");

        let org_items = org_result.unwrap();
        println!("  Found {} org components", org_items.len());

        let org_skills: Vec<_> = org_items.iter()
            .filter(|c| c.component_type == "skill")
            .collect();
        let org_hooks: Vec<_> = org_items.iter()
            .filter(|c| c.component_type == "hook")
            .collect();

        println!("  - Org Skills: {}", org_skills.len());
        println!("  - Org Hooks: {}", org_hooks.len());

        assert!(org_skills.len() > 0, "Should have org skills");
        if org_skills.len() > 0 {
            println!("  Example org skill: {}", org_skills[0].name);
        }

        // Step 2: Scan project directories
        println!("\nStep 2: Scanning project directories...");
        let folders = vec![
            FolderInput {
                path: "C:\\Projekt".to_string(),
                source: "windows".to_string(),
            },
            FolderInput {
                path: "C:\\Users\\freha296\\.claude".to_string(),
                source: "windows".to_string(),
            },
        ];

        let scan_result = scan_directories(folders);
        assert!(scan_result.is_ok(), "scan_directories should succeed");

        let all_items = scan_result.unwrap();
        println!("  Found {} total project/personal components", all_items.len());

        // Step 3: Categorize results by scope
        println!("\nStep 3: Categorizing by scope...");
        let project_items: Vec<_> = all_items.iter()
            .filter(|c| {
                let p = c.path.to_lowercase();
                !p.contains("/.claude/") && !p.contains("\\.claude\\")
            })
            .collect();

        let personal_items: Vec<_> = all_items.iter()
            .filter(|c| {
                let p = c.path.to_lowercase();
                p.contains("/.claude/") || p.contains("\\.claude\\")
            })
            .collect();

        println!("  - Project items: {}", project_items.len());
        println!("  - Personal items: {}", personal_items.len());

        let project_skills: Vec<_> = project_items.iter()
            .filter(|c| c.component_type == "skill")
            .collect();
        let personal_skills: Vec<_> = personal_items.iter()
            .filter(|c| c.component_type == "skill")
            .collect();

        println!("  - Project Skills: {}", project_skills.len());
        println!("  - Personal Skills: {}", personal_skills.len());

        // Step 4: Verify we have all the expected skills from spact
        println!("\nStep 4: Verifying expected skills from C:\\Projekt\\SAS\\spact...");
        let spact_skills: Vec<_> = project_skills.iter()
            .filter(|s| s.path.to_lowercase().contains("spact"))
            .collect();
        println!("  Found {} SAS/spact skills", spact_skills.len());

        // Expected SAS skills
        let expected_names = vec!["SAS Migration", "SAS Patterns", "Python ETL", "SAS Swedish Encoding", "Dev Container Guide"];
        for expected in &expected_names {
            let found = spact_skills.iter().any(|s| &s.name == expected);
            println!("    - {}: {}", expected, if found { "✓" } else { "✗" });
        }

        // Step 5: Verify personal skills are found
        println!("\nStep 5: Verifying personal skills...");
        assert!(personal_skills.len() > 0, "Should have personal skills from C:\\Users\\freha296\\.claude");
        println!("  Found {} personal skills", personal_skills.len());

        if personal_skills.len() > 0 {
            let first_few: Vec<_> = personal_skills.iter().take(5).map(|s| &s.name).collect();
            println!("  Examples: {:?}", first_few);
        }

        // Final summary
        println!("\n=== INTEGRATION TEST SUMMARY ===");
        println!("✓ Org catalog fetch: {} skills, {} hooks", org_skills.len(), org_hooks.len());
        println!("✓ Project directory scan: {} components", project_items.len());
        println!("✓ Personal directory scan: {} components", personal_items.len());
        println!("✓ Total unique items: {}", org_items.len() + all_items.len());
        println!("✓ INTEGRATION TEST PASSED\n");
    }
}

#[allow(dead_code)]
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

/// Input for scan_dirs_cmd command
#[derive(Debug, Deserialize)]
pub struct FolderInput {
    pub path: String,
    pub source: String,
}

/// Scan multiple project folders for .claude/ components
pub fn scan_directories(folders: Vec<FolderInput>) -> Result<Vec<DiscoveredComponent>, String> {
    let mut results = Vec::new();

    // Scan provided project folders
    for folder in &folders {
        match scan_directory_inner(&folder.path, &folder.source) {
            Ok(mut items) => results.append(&mut items),
            Err(e) => eprintln!("Skanning misslyckades för {}: {}", folder.path, e),
        }
    }

    // Scan personal ~/.claude directly (not the whole home dir, which is slow)
    if let Some(home) = get_home_dir() {
        let claude_dir = PathBuf::from(&home).join(".claude");
        if claude_dir.exists() {
            let claude_str = claude_dir.to_string_lossy().to_string();
            if let Ok(mut personal) = scan_directory_inner(&claude_str, "windows") {
                results.append(&mut personal);
            }
        }
    }

    // Deduplicate by path to prevent double-counting when user adds ~/.claude explicitly
    let mut seen = std::collections::HashSet::new();
    results.retain(|c| seen.insert(c.path.clone()));

    Ok(results)
}

/// Fetch org catalog from local catalog/ directory
pub fn fetch_org_catalog(catalog_path: Option<String>) -> Result<Vec<DiscoveredComponent>, String> {
    // Resolve catalog path
    let base = if let Some(path) = catalog_path {
        PathBuf::from(path)
    } else {
        // Try multiple locations in priority order
        let mut candidates: Vec<PathBuf> = vec![];

        if let Ok(cwd) = std::env::current_dir() {
            candidates.push(cwd.join("catalog"));
            if let Some(parent) = cwd.parent() {
                candidates.push(parent.join("catalog"));
            }
        }

        // Packaged app: look relative to the executable
        if let Ok(exe) = std::env::current_exe() {
            if let Some(exe_dir) = exe.parent() {
                candidates.push(exe_dir.join("catalog"));
            }
        }

        candidates.push(PathBuf::from("catalog"));
        candidates.push(PathBuf::from("../catalog"));

        let mut found = None;
        for candidate in candidates {
            if candidate.exists() {
                found = Some(candidate);
                break;
            }
        }

        found.ok_or_else(|| "Katalogen hittades inte på någon av de förväntade platserna".to_string())?
    };

    if !base.exists() {
        return Err(format!("Katalogen finns inte: {}", base.display()));
    }

    let mut results = Vec::new();

    // Scan catalog/skills/
    let skills_dir = base.join("skills");
    if skills_dir.exists() {
        if let Ok(entries) = fs::read_dir(&skills_dir) {
            for entry in entries.flatten() {
                let skill_dir = entry.path();
                let skill_md = skill_dir.join("SKILL.md");
                if skill_md.exists() {
                    let dir_name = entry.file_name().to_str().unwrap_or("unknown").to_string();
                    results.push(build_skill_component(&skill_md, &dir_name, "windows", None, None));
                }
            }
        }
    }

    let hooks_dir = base.join("hooks");
    if hooks_dir.exists() {
        if let Ok(entries) = fs::read_dir(&hooks_dir) {
            for entry in entries.flatten() {
                let hook_dir = entry.path();
                if hook_dir.is_dir() {
                    let name = entry.file_name().to_str().unwrap_or("unknown").to_string();
                    results.push(build_hook_component(&hook_dir, name, "windows", None, None));
                }
            }
        }
    }

    Ok(results)
}

// Separate module for Tauri commands to avoid macro issues
mod commands {
    use crate::{DiscoveredComponent, FolderInput, fetch_org_catalog, scan_directories};
    use tauri::Manager;

    #[tauri::command]
    pub fn scan_directories_cmd(folders: Vec<FolderInput>) -> Result<Vec<DiscoveredComponent>, String> {
        scan_directories(folders)
    }

    #[tauri::command]
    pub fn fetch_org_catalog_cmd(
        app: tauri::AppHandle,
        catalog_path: Option<String>,
    ) -> Result<Vec<DiscoveredComponent>, String> {
        if let Some(explicit) = catalog_path {
            return fetch_org_catalog(Some(explicit));
        }

        // Prefer the bundled catalog/ (packaged app) over cwd-relative fallback
        if let Ok(resource_dir) = app.path().resource_dir() {
            let bundled = resource_dir.join("catalog");
            if bundled.exists() {
                return fetch_org_catalog(Some(bundled.to_string_lossy().to_string()));
            }
        }

        // Fall back to cwd / exe-relative search
        fetch_org_catalog(None)
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            commands::scan_directories_cmd,
            commands::fetch_org_catalog_cmd,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
