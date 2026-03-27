---
name: Copier Template
description: Hjälper till att skapa och underhålla Copier-mallar för UCR:s ~15 register-projekt. Känner till UCR:s template-struktur och hur man hanterar uppdateringar mot befintliga repos.
category: ETL
tags: [Copier, Scaffolding, Template]
version: 1.0.0
author: UCR
---

# Copier Template

Används när du arbetar med UCR:s Copier-baserade projektmall för register-repos.

## Vad är Copier?

Copier genererar projekt från mallar och kan sedan *uppdatera* befintliga projekt
när mallen ändras – till skillnad från Cookiecutter.

## UCR:s mallstruktur

```
ucr-register-template/
  {{register_namn}}/
    pyproject.toml
    .claude/
      CLAUDE.md          ← Register-specifik kontext
      skills/            ← Plats för register-skills
    etl/
      __init__.py
      pipeline.py
    dashboard/
      app.py
    tests/
    docker-compose.yml
  copier.yml             ← Frågorna som ställs vid generering
```

## Generera nytt register-projekt

```bash
copier copy gh:ucr/ucr-register-template ./nytt-register
# Svarar på: register_namn, register_kod, har_dashboard (y/n)
```

## Uppdatera befintligt projekt

```bash
cd befintligt-register
copier update
# Visar diff, låter dig välja vad som ska uppdateras
```

## Viktiga filer att aldrig skriva över

Lägg dessa i `.copier-answers.yml` under `_skip_if_exists`:
- `etl/pipeline.py` – register-specifik logik
- `.claude/skills/` – register-specifika skills
- `dashboard/callbacks.py`
