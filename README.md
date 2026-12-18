# happyDSP plugin for Grok Bot

<img src="assets/logo.svg" alt="happyDSP" width="96" height="96" align="right">

Connect your agent to [happyDSP](https://happydsp.com) for delivery fleet operations.

This plugin provides:

- **MCP connector**: the remote happyDSP MCP server at `https://mcp.happydsp.com/mcp`, secured with OAuth 2.0 (dynamic client registration, no client ID or secrets to configure).
- **Skills**: guided workflows for signing in, loading context, and setting up the happyDSP browser companion.
- **Bot recipes**: ready-made bot templates you can turn into a new bot in one step.

## Install

### Grok Bot / Cursor Marketplace

1. Open the plugin marketplace and search for **happyDSP**.
2. Click **Install**.
3. When prompted, click **Connect** on the happyDSP card, leave **Client ID** blank, and finish the happyDSP sign-in in your browser.

### Manual install

1. Clone this repository:

   ```sh
   git clone https://github.com/happyDSP/happydsp-bot
   ```

2. Add it as a local plugin in Grok Bot or Cursor (the manifests are `plugin.json` and `.cursor-plugin/plugin.json`).
3. Or add only the connector: create a remote MCP server with URL `https://mcp.happydsp.com/mcp`, leave Client ID blank, and sign in in the browser.

## Skills

| Skill | What it does |
| --- | --- |
| [`connect-happydsp`](skills/connect-happydsp/SKILL.md) | Connects and signs in to happyDSP, recovers from "Not signed in" errors, and loads context (`get_overview`, `get_context`) before the first answer. |
| [`setup-companion-extension`](skills/setup-companion-extension/SKILL.md) | Installs or updates the happyDSP browser companion in Chrome from `~/happydsp-extension`. |
| [`create-bot-from-template`](skills/create-bot-from-template/SKILL.md) | Creates a new bot from one of the recipes below, with its name, memories, skills, and routines. |

## Bot recipes

| Recipe | File | Purpose |
| --- | --- | --- |
| Ops Assistant | [`templates/ops-assistant.json`](templates/ops-assistant.json) | Daily operations: station board, drivers, vehicles, coaching, and chat. Asks before any write. Includes a webhook routine slot. |
| Setup Attendant | [`templates/mcp-attendant.json`](templates/mcp-attendant.json) | Onboarding: helps admins connect happyDSP, understand the tools, and set up the browser companion. |
| Page Builder | [`templates/generated-pages.json`](templates/generated-pages.json) | Builds generated pages: checks data with `describe_data`, binds to data sources, sets viewer permissions before saving. |

Recipes never contain webhook URLs, keys, or other secrets. Webhook triggers are created fresh for each new bot.

## Native Grok Bot Templates

Published native Grok Bot templates will be linked here once they are available.

| Template | Share link |
| --- | --- |
| happyDSP Ops Assistant | _Coming soon_ |
| happyDSP Setup Attendant | _Coming soon_ |
| happyDSP Page Builder | _Coming soon_ |

## Security

- Sign-in happens only in your browser through OAuth. Never paste passwords, credentials, or tokens into chat.
- This repository is public and contains no secrets. CI runs `node scripts/check-public-safety.mjs` on every push and pull request to enforce that.

## Development

Requires Node.js 20 or newer (no npm dependencies).

```sh
node scripts/check-public-safety.mjs
```

## License

[MIT](LICENSE)
