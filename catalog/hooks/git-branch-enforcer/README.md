# Git Branch Enforcer Hook

**Typ**: PreToolUse  
**Trigger**: Bash-kommandon som innehåller `git commit` eller `git push`  

Säkerställer att Claude aldrig committar direkt till `main` eller `master`.

## Vad den gör

- Läser aktuell branch med `git branch --show-current`
- Blockerar `git commit` och `git push` om branch är `main` eller `master`
- Föreslår att skapa en feature-branch

## Installation

```json
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "Bash",
        "hooks": [
          {
            "type": "command",
            "command": "python ~/.claude/hooks/git-branch-enforcer/enforcer.py"
          }
        ]
      }
    ]
  }
}
```
