---
name: connect-happydsp
description: Connect and sign in to the happyDSP MCP server, recover from sign-in errors, and load happyDSP context (get_overview, get_context) before answering fleet operations questions.
---

# Connect happyDSP

Use this skill whenever the user wants to use happyDSP, when happyDSP tools are missing, or when a happyDSP tool reports that the user is not signed in.

## 1. Make sure the connector is installed and signed in

If the happyDSP tools are not available, or the connector has never been signed in, send the user to the **Connect** card and walk them through it:

1. Add a remote MCP server with the HTTPS URL `https://mcp.happydsp.com/mcp`.
2. Leave **Client ID** blank. happyDSP uses OAuth 2.0 with dynamic client registration, so no client ID or secret is needed.
3. Click **Connect** and finish the happyDSP sign-in in the browser window that opens.
4. Come back to the chat once sign-in completes.

## 2. Handle "Not signed in"

If any happyDSP tool returns:

> Not signed in. Reconnect the happyDSP MCP server to sign in again.

then:

- Tell the user their happyDSP sign-in has expired or was revoked.
- Ask them to reconnect happyDSP from the **Connect** card and complete sign-in in the browser.
- Retry the original request once they confirm they are signed in. Do not loop retries while they are still signed out.

## 3. Load context before the first answer

Right after sign-in, and before giving the first happyDSP answer in a conversation:

1. Call `get_overview` first. It describes the organization, available tools, and house rules.
2. When the question needs deeper rules, call `get_context` for 1-3 relevant topics (for example scheduling, coaching, or vehicles). Do not fetch every topic.
3. Answer using that context. Re-use it for the rest of the conversation instead of calling `get_overview` again.

## Safety

- Never ask the user to paste passwords, credentials, or tokens into the chat. Sign-in always happens in the browser through the Connect card.
- If the user pastes a credential anyway, do not repeat it, store it, or save it to memory; tell them to rotate it.
