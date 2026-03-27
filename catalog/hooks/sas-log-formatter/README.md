# SAS Log Formatter Hook

**Typ**: PostToolUse  
**Trigger**: Alla tool-anrop  

Formaterar Claude:s output när den genererar SAS-relaterad kod eller loggar,
så att den matchar SAS Enterprise Guide-stil med radantal och tidsstämplar.

## Vad den gör

- Lägger till NOTE/WARNING/ERROR-prefix på meddelanden (SAS-stil)
- Lägger till radantal vid kodblock
- Tidsstämplar på alla log-rader

## Exempel på output

```
NOTE: 2025-03-27 14:32:01 - Kod genererad (47 rader)
NOTE: Inga SAS special missing values hittades i källkoden.
WARNING: PROC SQL-sats utan QUIT; detekterad på rad 23.
```

## Installation

```json
{
  "hooks": {
    "PostToolUse": [
      {
        "matcher": ".*",
        "hooks": [
          {
            "type": "command",
            "command": "python ~/.claude/hooks/sas-log-formatter/formatter.py"
          }
        ]
      }
    ]
  }
}
```
