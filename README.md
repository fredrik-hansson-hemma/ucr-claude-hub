# UCR Claude Hub

Desktopapp för att discovera, hantera och dela Claude Code-komponenter inom Uppsala Clinical Research Center.

## Vad är det här?

UCR Claude Hub hjälper utvecklare att:

- **Discovera** UCR:s gemensamma skills, hooks och MCP-servrar
- **Se** vilka Claude Code-komponenter som finns i sina lokala projekt-repos (branch-aware)
- **Hantera** sina personliga `~/.claude`-komponenter
- **Kopiera** UCR-komponenter till eget projekt eller personlig katalog
- **Jämföra** sin lokala kopia med senaste UCR-version
- **Bidra** tillbaka förbättringar via Bitbucket Pull Request

## Förutsättningar

- Windows 11 med WSL2 (primär målgrupp)
- [Node.js](https://nodejs.org/) 20+
- [Rust](https://rustup.rs/) (för Tauri)
- [Tauri CLI](https://tauri.app/start/): `cargo install tauri-cli`

## Kom igång

```bash
# Installera beroenden
npm install

# Starta i dev-läge
npm run tauri dev

# Bygg produktion
npm run tauri build
```

## Projektstruktur

```
catalog/          UCR:s gemensamma Claude-komponenter
  skills/         Skills (en katalog per skill med SKILL.md)
  hooks/          Hooks (README.md + settings.json per hook)
  mcp/            MCP-serverkonfigurationer
src/              React-applikationen
src-tauri/        Tauri/Rust-kärnan
.github/          CI/CD med GitHub Actions
```

## Lägga till en ny UCR-skill

1. Skapa `catalog/skills/ditt-skill-namn/SKILL.md`
2. Följ schemat i [CLAUDE.md](./CLAUDE.md)
3. Skapa ett PR – efter merge synkas skillet till alla användare

## Licens

Intern UCR-applikation. Öppen källkod utan garanti.
