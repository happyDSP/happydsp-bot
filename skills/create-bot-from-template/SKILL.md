---
name: create-bot-from-template
description: Create a new happyDSP-ready bot from one of the recipes in templates/*.json, setting its name, instructions, starting memories, skills, and routines.
---

# Create a bot from a happyDSP template

This plugin ships bot recipes in `templates/`:

| Template | File | What it does |
| --- | --- | --- |
| Ops Assistant | `templates/ops-assistant.json` | Daily operations: station board, drivers, vehicles, coaching, chat. Asks before writes. |
| Setup Attendant | `templates/mcp-attendant.json` | Onboarding: connect happyDSP, explain tools, set up the browser companion. |
| Page Builder | `templates/generated-pages.json` | Builds generated pages backed by data sources with viewer permissions. |

## Steps

1. **Pick a template.** If the user has not chosen one, show the table above and ask which they want. Offer to rename the bot.
2. **Read the recipe.** Open the chosen `templates/<id>.json` and read these fields:
   - `name`, `description`: the bot's display name and summary (use the user's custom name if given).
   - `instructions`: the bot's system instructions / persona.
   - `memories`: starting memories to add to the new bot.
   - `skillPaths`: skills from this plugin to attach (paths relative to the plugin root).
   - `gettingStartedSkill` (optional): the skill the bot should run on its first conversation.
   - `routines`: scheduled or triggered routines to create.
3. **Show a summary** of what will be created (name, instructions, memories, skills, routines) and ask the user to confirm.
4. **Create the bot** with the confirmed name, description, and instructions. If the bot cannot be created directly, give the user the exact values to paste into the bot creation form.
5. **Add starting memories** one per entry in `memories`.
6. **Attach skills** listed in `skillPaths`.
7. **Create routines.** For each entry in `routines`:
   - Use its `name`, `description`, and `prompt`.
   - If `trigger` is `"webhook"`, create a **new** webhook trigger for the bot. The platform generates the webhook URL and key at creation time. The recipe never contains a URL or key, and you must not copy one from another bot.
   - Show the user where to find the new webhook URL and key in the bot settings, but do not paste the key into chat, memories, or files.
8. **First run.** If `gettingStartedSkill` is set, tell the user the bot will start with that skill (for example `connect-happydsp` to sign in to happyDSP), and suggest they open the new bot and say hello.

## Rules

- Never embed secrets, webhook URLs, or keys in templates or memories.
- Do not change the template files themselves; customize only the new bot.
- If a referenced skill path does not exist, tell the user and continue with the rest.
