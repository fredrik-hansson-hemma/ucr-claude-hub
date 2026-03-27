# UCR MCP-servrar

MCP-servrar (Model Context Protocol) utökar Claude Code med direktåtkomst till
externa system. UCR konfigurerar följande MCP-servrar centralt.

## Tillgängliga MCP-servrar

### Bitbucket MCP
Ger Claude direktåtkomst till UCR:s Bitbucket-repos för att läsa kod,
skapa PR:er och söka i commit-historik.

```json
{
  "mcpServers": {
    "bitbucket": {
      "command": "npx",
      "args": ["-y", "@anthropic-ai/mcp-server-bitbucket"],
      "env": {
        "BITBUCKET_WORKSPACE": "ucr-uppsalaclinicalresearch",
        "BITBUCKET_TOKEN": "<din-token>"
      }
    }
  }
}
```

### Jira MCP  
Ger Claude tillgång till SPACT-projektet i Jira för att läsa tickets,
uppdatera status och länka commits till ärenden.

```json
{
  "mcpServers": {
    "jira": {
      "command": "npx",
      "args": ["-y", "@anthropic-ai/mcp-server-jira"],
      "env": {
        "JIRA_URL": "https://ucr.atlassian.net",
        "JIRA_TOKEN": "<din-token>"
      }
    }
  }
}
```

## Installation

Lägg till önskade MCP-servrar i din `~/.claude/settings.json` eller i
projektets `.claude/settings.json`. Se respektive servers README för
fullständig konfiguration.
