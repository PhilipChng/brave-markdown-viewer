# Markshore privacy

Markshore runs in your browser. It has no account system, analytics, advertising or document upload service.

## Documents and settings

Files you pick or drop and text you paste stay in the reader tab. Markshore keeps no document history. The standalone reader keeps the open document in the tab's session storage so a reload restores it. Closing the tab clears it, although Brave can restore it with the tab if you reopen closed tabs or continue where you left off. The example document and its illustration are bundled with the extension.

For a document already open in a tab, Markshore reads the text Brave has displayed. It does not request a second copy of the file. Opening a web URL still contacts the original site, and Brave's regular history and cache settings apply.

Markshore stores your theme, typeface, text size and page width in local extension storage. These preferences apply across tabs in the same browser profile. **Aa → Reset preferences** restores the defaults. Removing the extension clears its local settings.

## Permissions

| Capability                                                   | Purpose                                                                                                                              |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| `storage`                                                    | Save reading preferences locally.                                                                                                    |
| `activeTab` and `scripting`                                  | Check the current tab's content type when you activate the toolbar action. Render text documents in place.                           |
| File URLs                                                    | Preview local Markdown paths automatically when file URL access is enabled. You can turn it off in the extension's **Details** page. |
| `raw.githubusercontent.com` and `gist.githubusercontent.com` | Preview Markdown files displayed as raw text on these hosts. Site access can be managed in Brave.                                    |

The [manifest](manifest.json) declares the exact permissions and URL filters. The reader ignores HTML pages and embedded frames. To open or paste a different document from a web preview, **Open** launches a separate extension tab.

## Links, images and clipboard

- Markshore bundles its scripts, fonts and icons. The reader does not depend on a remote CDN.
- A local file opened directly in Brave can display local images and resolve relative paths. Picked and pasted documents have no access to adjacent files.
- Remote images are shown as links or load controls. Choosing to load an image or follow a link contacts the destination through your browser. Image requests use a no-referrer policy.
- **Copy** writes the selected code block or Markdown source to your system clipboard. Pasting uses the browser's normal paste event. Markshore requests no background clipboard access.

If you have a question, [open an issue](https://github.com/PhilipChng/brave-markdown-viewer/issues) using a small, non-sensitive example.
