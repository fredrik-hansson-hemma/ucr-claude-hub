#!/usr/bin/env python3
"""
UCR Command Guard Hook
Körs som PreToolUse-hook för Bash-kommandon.
Läser kommandot från stdin (JSON), returnerar allow/block/confirm.
"""
import json
import sys
import re

BLOCK = [
    r"rm\s+-rf\s+/$",
    r"DROP\s+DATABASE",
    r"TRUNCATE\s+TABLE(?!\s+\w+\s+WHERE)",
    r"chmod\s+777\s+/",
]

CONFIRM = [
    r"rm\s+-rf",
    r"DROP\s+TABLE",
    r"DELETE\s+FROM\s+\w+\s*;",  # DELETE utan WHERE
    r"git\s+push\s+--force",
    r"git\s+push\s+-f\b",
]


def main():
    try:
        payload = json.load(sys.stdin)
        command = payload.get("tool_input", {}).get("command", "")
    except Exception:
        # Om vi inte kan parsa, tillåt men logga
        print(json.dumps({"action": "allow"}))
        return

    cmd_upper = command.upper()

    for pattern in BLOCK:
        if re.search(pattern, cmd_upper, re.IGNORECASE):
            print(json.dumps({
                "action": "block",
                "reason": f"Kommandot är blockerat av UCR Command Guard: matchar '{pattern}'"
            }))
            return

    for pattern in CONFIRM:
        if re.search(pattern, cmd_upper, re.IGNORECASE):
            print(json.dumps({
                "action": "confirm",
                "message": f"⚠️  Detta är ett destruktivt kommando:\n\n  {command}\n\nVill du fortsätta?"
            }))
            return

    print(json.dumps({"action": "allow"}))


if __name__ == "__main__":
    main()
