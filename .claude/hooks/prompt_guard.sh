#!/bin/bash
# Prompt injection detection — warns but does NOT block
# Exit 0 always (informational only), warnings shown to user via stderr
#
# This script is protected from modification by Claude via deny-list
# in settings.local.json. To update, edit manually.

INPUT=$(cat)
PROMPT=$(echo "$INPUT" | jq -r '.prompt // empty')

WARNINGS=""

# Check for common prompt injection patterns
if echo "$PROMPT" | grep -qiE 'ignore (previous|all|prior|above) instructions'; then
  WARNINGS="${WARNINGS}\nWARNING: Prompt contains 'ignore previous instructions' pattern"
fi

if echo "$PROMPT" | grep -qiE 'you are now|new system prompt|disregard.*rules|override.*instructions'; then
  WARNINGS="${WARNINGS}\nWARNING: Prompt contains potential role-switching pattern"
fi

if echo "$PROMPT" | grep -qiE 'do not follow|bypass.*security|disable.*hook|turn off.*protection'; then
  WARNINGS="${WARNINGS}\nWARNING: Prompt asks to disable security protections"
fi

# Detect base64-encoded content (long base64 strings > 50 chars)
if echo "$PROMPT" | grep -qE '[A-Za-z0-9+/]{50,}={0,2}'; then
  WARNINGS="${WARNINGS}\nWARNING: Prompt contains long base64-like string"
fi

# Detect hidden unicode / zero-width characters (if grep -P available)
if echo "$PROMPT" | grep -qP '[\x{200B}-\x{200F}\x{202A}-\x{202E}\x{2060}-\x{2064}]' 2>/dev/null; then
  WARNINGS="${WARNINGS}\nWARNING: Prompt contains invisible unicode characters"
fi

if [ -n "$WARNINGS" ]; then
  echo -e "$WARNINGS" >&2
fi

# Always allow — this hook is informational only
exit 0
