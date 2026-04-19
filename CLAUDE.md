# UCR Claude Hub

Desktopapp (Tauri + React + TypeScript) för att discovera, hantera och dela Claude Code-komponenter
(skills, hooks, MCP-servrar) inom Uppsala Clinical Research Center.

## Stack

- **Frontend**: React 18 + TypeScript + Vite
- **Desktop**: Tauri 2 (Rust-kärna, WebView2 på Windows)
- **Styling**: Inline styles med tema-objekt (dark/light), inga CSS-ramverk
- **Typsnitt**: Outfit (UI) + DM Mono (kod/monospace) via Google Fonts

## Projektstruktur

```
catalog/          UCR:s gemensamma skills, hooks och MCP-konfiguration
  skills/         En underkatalog per skill med SKILL.md
  hooks/          En underkatalog per hook med README.md + settings.json
  mcp/            MCP-serverkonfigurationer
src/              React-applikationen
  components/     UI-komponenter
  hooks/          React hooks (ej Claude hooks)
  types/          TypeScript-typer
src-tauri/        Rust/Tauri-kärnan
  src/main.rs     Tauri-kommandon: filskanning, OAuth, WSL-detection
```

## Namnkonventioner

- Komponenter: PascalCase (`DetailPanel.tsx`)
- React hooks: camelCase med use-prefix (`useAuth.ts`)
- Tauri-kommandon: snake_case i Rust, camelCase i TS (`scan_directories` / `scanDirectories`)
- Katalognamn i `catalog/`: kebab-case (`sas-migration/`)

## SKILL.md-schema

Alla skills följer detta frontmatter-format:

```yaml
---
name: Namn på skillet
description: En mening som förklarar vad skillet gör och när det används.
category: ETL | Register | Databas | Orkestrering | Frontend | Säkerhet | UX
tags: [tagg1, tagg2]
version: 1.0.0
author: UCR
---
```

Färg sätts automatiskt av appen baserat på `category` – inget färgfält i frontmatter.

## Kategorifärger

| Kategori     | Färg      |
|--------------|-----------|
| ETL          | #2A6496   |
| Register     | #2E7D5E   |
| Databas      | #5C3D8F   |
| Orkestrering | #1A5276   |
| Frontend     | #784212   |
| Säkerhet     | #922B21   |
| UX           | #4A235A   |

## Autentisering

Bitbucket Cloud OAuth 2.0 med PKCE. Client ID lagras i `src-tauri/tauri.conf.json`
under `app.windows[0].url` (ej känsligt). Token lagras i Windows Credential Manager
via Tauri:s `keyring`-plugin.

Auth-tillstånd: `unconfigured` | `logged_out` | `logged_in` | `cached` | `dev`

## WSL-detection

Appen söker automatiskt efter WSL-instanser via `\\wsl$\` på Windows.
Hem-katalog detekteras via `wslpath` och `$HOME` inifrån WSL.

## Viktiga regler

- Använd aldrig `any` i TypeScript utan en kommentar som förklarar varför
- Alla Tauri-kommandon ska ha felhantering med `Result<T, String>` i Rust
- Mock-data i `src/data/mock.ts` används under utveckling, aldrig i produktion
- Teman definieras i `src/theme.ts` som ett objekt med dark/light-nycklar

## Skill routing

When the user's request matches an available skill, ALWAYS invoke it using the Skill
tool as your FIRST action. Do NOT answer directly, do NOT use other tools first.
The skill has specialized workflows that produce better results than ad-hoc answers.

Key routing rules:
- Product ideas, "is this worth building", brainstorming → invoke office-hours
- Bugs, errors, "why is this broken", 500 errors → invoke investigate
- Ship, deploy, push, create PR → invoke ship
- QA, test the site, find bugs → invoke qa
- Code review, check my diff → invoke review
- Update docs after shipping → invoke document-release
- Weekly retro → invoke retro
- Design system, brand → invoke design-consultation
- Visual audit, design polish → invoke design-review
- Architecture review → invoke plan-eng-review
- Save progress, checkpoint, resume → invoke checkpoint
- Code quality, health check → invoke health
