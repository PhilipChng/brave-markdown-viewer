# Markshore

A Markdown viewer for **Brave on desktop**. Open a local file, read a raw README, or paste Markdown into a new tab. The reader works offline and keeps your documents on your device.

**[Download Markshore for Brave](https://github.com/PhilipChng/brave-markdown-viewer/releases/download/v1.0.0/markshore-1.0.0.zip)** · [Release notes and checksum](https://github.com/PhilipChng/brave-markdown-viewer/releases/latest) · [Privacy](PRIVACY.md)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/reader-dark.png">
  <img src="docs/images/reader.png" alt="Markshore reading field notes with a section outline, a lighthouse illustration and a tip" width="100%">
</picture>

## Install in Brave

1. Download the **markshore-1.0.0.zip** release above. Extract it to a folder you can keep. The folder should contain `manifest.json`.
2. Open `brave://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and select the extracted folder.
4. Open the Extensions menu and pin **Markshore**. Click its icon and choose **Read example** to try the [bundled field notes](docs/field-notes.md).

For automatic previews of local files, open **Markshore → Details** in `brave://extensions` and enable **Allow access to file URLs**. Open a `.md` file in Brave or refresh a tab you already had open. The file picker and paste field work without this permission.

To update, replace the contents of the same folder with the next release and click **Reload** on the extension card. GitHub's source archives contain the development project. Use the named release ZIP for installation.

## Open a document

| Where your Markdown is                       | How to read it                                                                        |
| -------------------------------------------- | ------------------------------------------------------------------------------------- |
| A file on your computer                      | Click the toolbar icon, then **Open file**, or drop a file into the reader tab.       |
| On the clipboard                             | Paste directly on the welcome screen, or choose **Paste Markdown**.                   |
| A local file with nearby images or links     | Enable file URL access and open the file directly in Brave so relative paths resolve. |
| A GitHub or Gist file                        | Click **Raw**. Markshore automatically previews matching Markdown paths.              |
| A plain text or Markdown tab on another site | Click the toolbar icon to render that tab in place. Click again to switch views.      |
| A regular web page                           | Click the icon to open a separate reader tab. The site stays as it was.               |

The toolbar shortcut is **Alt+Shift+M** (**Option+Shift+M** on macOS). Change it in `brave://extensions/shortcuts` if it conflicts with another shortcut.

## Reading tools

- Jump between headings from **Contents**. The outline follows your position and shows an estimated reading time.
- Choose **Reader** or **Source**. Each view remembers its scroll position while the document is open.
- Click **Aa** for system, light, sepia or dark mode, two typefaces, adjustable text size and three page widths.
- Read tables, task lists, strikethrough, footnotes, GitHub-style alerts and collapsible YAML front matter. Copy individual code blocks or the full Markdown source.
- Print or save a clean PDF with the browser's print dialog. Use **Ctrl+P** or **⌘P** on pages that block scripted printing.

![A TypeScript code block with syntax highlighting and a copy button in Markshore's dark theme](docs/images/code.png)

## What to expect

- Automatic previews recognize `.md`, `.markdown`, `.mdown`, `.mkd`, `.mkdn` and `.mdtxt` when Brave displays them as text. Web servers can force a download. Open the downloaded file with Markshore in that case.
- The file picker accepts Markdown and plain text up to 5 MiB, in UTF-8 or UTF-16 with a byte order mark. A picked or dropped file gives the reader access to that file alone. A refresh keeps the open document until you close the tab.
- Markshore sanitizes embedded HTML. Remote images require a click. Linked badges keep their destinations as text links. On GitHub Raw, remote images open as links because the page restricts embedded media.
- The extension is read-only. Task boxes reflect the original file. Unsupported code languages and large blocks stay readable as plain text.

## Build from source

Use Node.js 22.18 or newer and npm. The extension uses Manifest V3 and targets Chromium 120 or newer.

```sh
npm ci
npm run build
```

Load `dist/` as an unpacked extension. After making changes, rebuild and click **Reload** in `brave://extensions`.

```sh
npm run check
npx playwright install chromium --no-shell
npm test
npm run package
npm run test:package
```

Set `BROWSER_PATH` to a Brave executable to run the same checks there. For example, on Linux with Brave on your path, run `BROWSER_PATH="$(command -v brave)" npm run test:package`. Run `npm run screenshots` to refresh the images above from the bundled example.

The packaging command writes a ZIP and SHA-256 checksum to `release/`. The package test verifies the checksum, extracts the ZIP into a temporary directory and runs the browser suite against that copy. [CI](https://github.com/PhilipChng/brave-markdown-viewer/actions/workflows/ci.yml) runs the package tests on both Brave and Chromium.

## License

[MIT](LICENSE) © PhilipChng. Each release includes licenses for its bundled libraries, icons and fonts in `THIRD_PARTY_NOTICES.txt`.
