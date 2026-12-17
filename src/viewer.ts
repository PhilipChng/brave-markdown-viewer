import { registerFonts } from './fonts';
import { highlight } from './highlight';
import { BookOpen, CodeXml, FileText, FolderOpen, Printer, WrapText } from 'lucide';
import { appearance } from './appearance';
import logo from './logo.svg';
import { render, type DocumentInfo } from './markdown';
import { outline } from './outline';
import { button, copyButton, element, icon } from './ui';
import styles from './viewer.css';
import prose from './prose.css';

function jumpToAnchor() {
  const id = location.hash.slice(1);
  if (!id) return;
  let decoded = id;
  try {
    decoded = decodeURIComponent(id);
  } catch {
    // Some filenames and Markdown anchors contain a literal percent sign.
  }
  (document.getElementById(decoded) ?? document.getElementById(id))?.scrollIntoView();
}

export async function mount(initial?: DocumentInfo) {
  const prefs = await appearance();
  registerFonts();
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(styles + '\n' + prose);
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
  document.body.dataset.markshore = '';
  if (!document.documentElement.lang) document.documentElement.lang = 'en';

  const side = outline();
  const header = element('header', 'toolbar');
  const brand = element('div', 'brand row');
  // The only static SVG here is the bundled application mark.
  brand.innerHTML = logo;
  brand.append('Markshore');
  const file = element('div', 'filename row');
  const name = element('span');
  file.append(icon(FileText, 16), name);
  const actions = element('div', 'actions row');
  const modes = element('div', 'view-switch row');
  modes.setAttribute('role', 'group');
  modes.setAttribute('aria-label', 'Document view');
  const read = button('Reader', BookOpen, () => changeMode(false), true);
  const raw = button('Source', CodeXml, () => changeMode(true), true);
  modes.append(read, raw);
  // Sandboxed raw documents (including GitHub) disallow scripted print dialogs.
  const sandboxed = !!initial && location.protocol !== 'file:' && window.origin === 'null';
  const shortcut = navigator.platform.includes('Mac') ? '⌘ P' : 'Ctrl + P';
  const printHelp = element(
    'div',
    'popover print-help',
    `Press ${shortcut} to print or save as PDF.`,
  );
  printHelp.popover = 'auto';
  printHelp.setAttribute('role', 'status');
  const print = button('Print document', Printer, () => {
    if (!sandboxed) window.print();
  });
  if (sandboxed) print.popoverTargetElement = printHelp;
  const open = button(
    'Open',
    FolderOpen,
    () => {
      if (initial) void chrome.runtime.sendMessage('open-reader');
    },
    true,
  );
  open.classList.add('primary');
  actions.append(modes, prefs.toggle, print, open);
  header.append(brand, side.toggle, file, actions);

  const main = element('main');
  const article = element('article', 'prose');
  // The interface is English, but the document's language is unknown: let assistive tech choose.
  article.lang = '';
  const source = element('section', 'source');
  const code = element('pre');
  const sourceBar = element('div', 'source-bar row');
  const wrap = button('Wrap lines', WrapText, () => {
    wrap.setAttribute('aria-pressed', String(code.classList.toggle('wrap')));
  });
  code.className = 'wrap';
  wrap.setAttribute('aria-pressed', 'true');
  source.append(sourceBar, code);
  const welcome = element('div', 'welcome');
  main.append(welcome, article, source);
  document.body.replaceChildren(header, side.backdrop, side.aside, main, prefs.panel, printHelp);

  let isSource: boolean | undefined;
  let coloredSource = false;
  let readerY = 0;
  let sourceY = 0;
  let rendering = 0;
  function changeMode(next: boolean) {
    if (!welcome.hidden || next === isSource) return;
    if (isSource !== undefined) {
      if (isSource) sourceY = scrollY;
      else readerY = scrollY;
    }
    if (next && !coloredSource) {
      highlight(code, 'markdown');
      coloredSource = true;
    }
    isSource = next;
    article.hidden = next;
    source.hidden = !next;
    read.setAttribute('aria-pressed', String(!next));
    raw.setAttribute('aria-pressed', String(next));
    side.visible(!next);
    window.scrollTo(0, next ? sourceY : readerY);
  }

  function show(doc: DocumentInfo) {
    welcome.hidden = true;
    for (const control of [file, modes, print, open]) control.hidden = false;
    document.title = doc.name + ' — Markshore';
    name.textContent = doc.name;
    name.title = doc.name;
    code.textContent = doc.source;
    const count = doc.source
      ? doc.source.split('\n').length - Number(doc.source.endsWith('\n'))
      : 0;
    sourceBar.replaceChildren(
      element(
        'span',
        'line-count',
        `${count.toLocaleString('en')} ${count === 1 ? 'line' : 'lines'}`,
      ),
      wrap,
      copyButton(doc.source, 'Copy Markdown'),
    );
    readerY = 0;
    sourceY = 0;
    isSource = undefined;
    coloredSource = false;
    article.hidden = false;
    const token = ++rendering;
    function paint() {
      if (token !== rendering) return;
      try {
        const { fragment, headings } = render(doc);
        article.replaceChildren(fragment);
        if (!doc.source.trim()) article.append(element('p', 'empty', 'This file is empty.'));
        side.update(headings, article.innerText);
      } catch (error) {
        console.warn('Markshore could not render this document.', error);
        article.replaceChildren(
          element(
            'p',
            'empty',
            'Preview unavailable. Switch to Source to read the original Markdown.',
          ),
        );
        side.update([], '');
      }
      article.removeAttribute('aria-busy');
      if (isSource) side.visible(false);
      if (location.hash) {
        jumpToAnchor();
        void document.fonts.ready.then(jumpToAnchor);
      }
    }
    // Large documents block the page while rendering. Paint a status first so the wait is visible.
    const large = doc.source.length > 200_000;
    if (large) {
      article.setAttribute('aria-busy', 'true');
      article.replaceChildren(element('p', 'empty', `Rendering ${doc.name}…`));
      side.update([], '');
    }
    changeMode(false);
    if (large) requestAnimationFrame(() => setTimeout(paint));
    else paint();
  }

  if (initial) show(initial);
  else {
    for (const control of [file, modes, print, open, article, source]) control.hidden = true;
  }
  window.addEventListener('hashchange', jumpToAnchor);
  return { show, open, welcome };
}
