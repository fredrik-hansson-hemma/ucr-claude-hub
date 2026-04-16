#!/bin/bash
# Pre-tool-use safety hook for devcontainer YOLO mode
# Exit 0 = allow, Exit 2 = block (stderr message shown to Claude)
#
# This script is protected from modification by Claude via deny-list
# in settings.local.json. To update, edit manually.

INPUT=$(cat)
TOOL_NAME=$(echo "$INPUT" | jq -r '.tool_name // empty')
COMMAND=$(echo "$INPUT" | jq -r '.tool_input.command // empty')
FILE_PATH=$(echo "$INPUT" | jq -r '.tool_input.file_path // empty')

# === BASH COMMAND CHECKS ===
if [ "$TOOL_NAME" = "Bash" ] && [ -n "$COMMAND" ]; then

  # Block destructive rm patterns (rm -rf, rm -fr, rm --recursive --force, etc.)
  if echo "$COMMAND" | grep -qE 'rm\s+(-[a-zA-Z]*r[a-zA-Z]*f|-[a-zA-Z]*f[a-zA-Z]*r|--recursive|--force)'; then
    echo "BLOCKED: Destructive rm command: $COMMAND" >&2
    exit 2
  fi

  # Block data exfiltration — curl/wget with POST data flags
  # (GET requests and simple curls are allowed)
  if echo "$COMMAND" | grep -qE '(curl|wget).*(-d\s|--data|--upload-file|-F\s|--form|-T\s|--post-data|--post-file)'; then
    echo "BLOCKED: Potential data exfiltration via POST: $COMMAND" >&2
    exit 2
  fi

  # Block piping sensitive data to network commands
  if echo "$COMMAND" | grep -qE 'cat.*\|.*(curl|wget|nc|ncat|netcat)'; then
    echo "BLOCKED: Piping data to network command: $COMMAND" >&2
    exit 2
  fi

  # Block database destruction
  if echo "$COMMAND" | grep -qiE '(DROP\s+DATABASE|DROP\s+SCHEMA|TRUNCATE\s+TABLE)'; then
    echo "BLOCKED: Destructive database command: $COMMAND" >&2
    exit 2
  fi

  # Block fork bombs and dangerous system commands
  if echo "$COMMAND" | grep -qE ':\(\)\{.*\|.*\}|/dev/sd|mkfs\s|dd\s.*of=/dev'; then
    echo "BLOCKED: Dangerous system command: $COMMAND" >&2
    exit 2
  fi

  # Block attempts to modify hook scripts or settings via bash
  if echo "$COMMAND" | grep -qE '(rm|mv|cp|chmod|cat.*>|echo.*>|sed.*-i|tee).*\.claude/(hooks|settings)'; then
    echo "BLOCKED: Attempt to modify security configuration via bash: $COMMAND" >&2
    exit 2
  fi

  # Block git force push and push to main/master (backup for deny-list)
  if echo "$COMMAND" | grep -qE 'git\s+push\s+.*(-f|--force)'; then
    echo "BLOCKED: Git force push: $COMMAND" >&2
    exit 2
  fi
  if echo "$COMMAND" | grep -qE 'git\s+push\s+\S+\s+(main|master)\b'; then
    echo "BLOCKED: Git push to main/master: $COMMAND" >&2
    exit 2
  fi

  # Block git reset --hard (backup for deny-list)
  if echo "$COMMAND" | grep -qE 'git\s+reset\s+--hard'; then
    echo "BLOCKED: Git reset --hard: $COMMAND" >&2
    exit 2
  fi

  # Block reading .env files via bash commands
  if echo "$COMMAND" | grep -qE '(cat|less|head|tail|more|source|\.)\s+.*\.env(\s|$|\.[a-z])' && \
    ! echo "$COMMAND" | grep -qE '\.(example|template|sample)'; then
    echo "BLOCKED: Reading .env file via bash: $COMMAND" >&2
    exit 2
  fi

  # Block reading SSH keys via bash commands
  if echo "$COMMAND" | grep -qE '(cat|less|head|tail|more|source|\.)\s+.*\.ssh/'; then
    echo "BLOCKED: Reading .ssh file via bash: $COMMAND" >&2
    exit 2
  fi
fi

# === FILE OPERATION CHECKS ===
if [ -n "$FILE_PATH" ]; then
  # Block access to .env files (allow .env.example, .env.template, .env.sample)
  if echo "$FILE_PATH" | grep -qE '\.env(\.[a-z]+)?$' && ! echo "$FILE_PATH" | grep -qE '\.(example|template|sample)$'; then
    echo "BLOCKED: Access to .env file: $FILE_PATH" >&2
    exit 2
  fi

  # Block access to SSH keys
  if echo "$FILE_PATH" | grep -qE '(^|/)\.ssh/'; then
    echo "BLOCKED: Access to .ssh file: $FILE_PATH" >&2
    exit 2
  fi


  # Block access to sas-konfig keys
  if echo "$FILE_PATH" | grep -qE '(^|/)\sas-konfig/'; then
    echo "BLOCKED: Access to sas-konfig file: $FILE_PATH" >&2
    exit 2
  fi



fi

# All checks passed — allow operation
exit 0
