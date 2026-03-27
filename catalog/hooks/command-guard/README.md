# Command Guard Hook

**Typ**: PreToolUse  
**Trigger**: Bash-kommandon  

Blockerar farliga bash-kommandon och ber om bekräftelse för destruktiva operationer
innan Claude får köra dem.

## Vad den gör

- **Blockerar direkt**: `rm -rf /`, `DROP DATABASE`, `TRUNCATE` utan WHERE, `chmod 777`
- **Kräver bekräftelse**: `rm -rf`, `DROP TABLE`, `DELETE FROM` utan WHERE, `git push --force`
- **Loggar alltid**: Alla bash-kommandon Claude kör skrivs till `~/.claude/command-log.jsonl`

## Installation

Lägg till i `.claude/settings.json` i ditt projekt:

```json
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "Bash",
        "hooks": [
          {
            "type": "command",
            "command": "python ~/.claude/hooks/command-guard/guard.py"
          }
        ]
      }
    ]
  }
}
```

## Konfiguration

Skapa `~/.claude/hooks/command-guard/config.json` för att anpassa:

```json
{
  "block": ["rm -rf /", "DROP DATABASE"],
  "confirm": ["rm -rf", "DROP TABLE", "git push --force"],
  "log": true
}
```
