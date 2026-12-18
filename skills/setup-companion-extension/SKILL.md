---
name: setup-companion-extension
description: Install or update the happyDSP browser companion extension in Chrome using the get_companion_download MCP tool, extracting it to ~/happydsp-extension and loading it unpacked.
---

# Set up the happyDSP companion extension

The happyDSP companion is a Chrome extension that works alongside the happyDSP MCP tools. This skill installs it for the first time or updates it to the latest build.

Requires the happyDSP connector to be signed in. If it is not, follow the `connect-happydsp` skill first.

## Security rule (critical)

`get_companion_download` returns a short-lived download URL (valid for about 15 minutes).

- **Never** paste, echo, quote, or summarize the download URL in chat messages.
- **Never** save it to memories, notes, logs, scripts, or any persistent file.
- Use it only for the immediate temporary download, then delete the temporary zip after extracting.
- If the URL expires before the download finishes, call `get_companion_download` again rather than reusing an old one.

## 1. Get the latest build

Call the read-only MCP tool `get_companion_download`. It returns:

- the latest version number,
- the upload date,
- a short-lived download URL.

Tell the user the version and upload date only. Keep the URL to yourself.

## 2. Primary path: install on the user's own computer

Use this path by default. The extension always lives in the fixed folder `~/happydsp-extension` so updates replace it in place.

1. Download the zip to a temporary path (for example a new file under the system temp directory). Do not print the URL in the command output you show the user.
2. Extract the zip into `~/happydsp-extension`, overwriting any previous contents. Remove stale files from the old version first so nothing outdated is left behind.
3. Delete the temporary zip.
4. Confirm that `~/happydsp-extension/manifest.json` exists.

Example shell sequence (macOS / Linux), with the URL held only in a shell variable for this one command:

```sh
TMP_ZIP="$(mktemp -t happydsp-companion-XXXXXX).zip"
curl -fsSL -o "$TMP_ZIP" "$DOWNLOAD_URL"
rm -rf ~/happydsp-extension
mkdir -p ~/happydsp-extension
unzip -q -o "$TMP_ZIP" -d ~/happydsp-extension
rm -f "$TMP_ZIP"
unset DOWNLOAD_URL
```

On Windows, use PowerShell `Invoke-WebRequest` to a temp file, `Expand-Archive -Force` into `$HOME\happydsp-extension`, then `Remove-Item` the temp zip.

### One-time Chrome step

Guide the user through loading the extension the first time:

1. Open `chrome://extensions` in Chrome.
2. Turn on **Developer mode** (top-right toggle).
3. Click **Load unpacked**.
4. Select the `~/happydsp-extension` folder.
5. Confirm the **happyDSP companion** card appears and is enabled. Pin it from the extensions menu if they like.

## 3. Update flow

To update to the latest build:

1. Re-run this skill. It calls `get_companion_download` again and overwrites `~/happydsp-extension` with the new build.
2. In `chrome://extensions`, click **Reload** on the happyDSP companion card.

No need to remove and re-add the extension; the folder path stays the same.

## 4. Alternative path: the bot's own browser

Use this only when the user explicitly prefers to run the companion in the bot's own browser instead of their own computer.

1. On the bot's machine, download the zip to a temporary path using the same security rule.
2. Extract it into `~/happydsp-extension` on the bot's machine, overwriting previous contents.
3. Delete the temporary zip.
4. In the bot's Chrome, open `chrome://extensions`, enable **Developer mode**, click **Load unpacked**, and select `~/happydsp-extension`.
5. Tell the user it is installed in the bot's browser, and that they will need to sign in to happyDSP there if prompted.

Updates work the same way: re-run this skill on the bot's machine, then click **Reload** on the companion card.

## Troubleshooting

- **"Manifest file is missing or unreadable"**: the folder selected is one level too high or too low. Select the folder that directly contains `manifest.json`.
- **Download fails or returns an error**: the link probably expired. Call `get_companion_download` again.
- **Old version still showing**: click **Reload** on the companion card, or restart Chrome.
