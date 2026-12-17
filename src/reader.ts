import {
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronDown,
  ClipboardPaste,
  FileUp,
  FolderOpen,
  LockKeyhole,
  X,
  type IconNode,
} from 'lucide';
import sample from '../docs/field-notes.md';
import type { DocumentInfo } from './markdown';
import { button, element, icon } from './ui';
declare const Markshore: typeof import('./content');

async function start() {
  const { show, open, welcome } = await Markshore.mount();
  const picker = element('input');
  picker.type = 'file';
  picker.accept = '.md,.markdown,.mdown,.mkd,.mkdn,.mdtxt,.txt,text/markdown,text/plain';
  picker.hidden = true;
  const message = element('div', 'notice');
  message.hidden = true;
  message.setAttribute('role', 'alert');
  let timer: number;
  function report(text: string) {
    clearTimeout(timer);
    message.textContent = text;
    message.hidden = false;
    timer = window.setTimeout(() => {
      message.hidden = true;
    }, 5500);
  }

  function present(doc: DocumentInfo, keepAnchor = false) {
    message.hidden = true;
    if (!keepAnchor)
      history.replaceState(null, '', 'reader.html' + (doc.example ? '?example' : ''));
    show(doc);
  }

  function example(keepAnchor = false) {
    present({ name: 'field-notes.md', source: sample, example: true }, keepAnchor);
  }

  async function load(file?: File) {
    if (!file) return;
    if (
      !/\.(?:md|markdown|mdown|mkdn?|mdtxt|txt)$/i.test(file.name) &&
      !['text/markdown', 'text/plain'].includes(file.type)
    ) {
      report('Choose a Markdown or plain text file.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      report('This file is over 5 MiB. Choose a smaller document.');
      return;
    }
    try {
      const source = await file.text();
      if (source.includes('\0')) {
        report('This does not look like UTF-8 text. Try exporting the file as UTF-8.');
        return;
      }
      present({ name: file.name, source });
    } catch {
      report('Unable to read this file. Check its permissions and try again.');
    }
  }

  picker.addEventListener('change', () => {
    void load(picker.files?.[0]);
    picker.value = '';
  });

  const paste = element('dialog', 'paste');
  paste.setAttribute('aria-label', 'Paste Markdown');
  const heading = element('div', 'row between');
  const field = element('textarea');
  field.setAttribute('aria-label', 'Markdown');
  field.placeholder = '# Paste your Markdown here…';
  field.autofocus = true;
  field.spellcheck = false;
  const submit = button(
    'Open in reader',
    BookOpen,
    () => {
      if (!field.value.trim()) return;
      present({ name: 'pasted.md', source: field.value });
      paste.close();
    },
    true,
  );
  submit.classList.add('primary');
  submit.disabled = true;
  field.addEventListener('input', () => {
    submit.disabled = !field.value.trim();
  });
  field.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) submit.click();
  });
  heading.append(
    element('strong', '', 'Paste Markdown'),
    button('Close', X, () => paste.close()),
  );
  const pasteFooter = element('div', 'row between');
  pasteFooter.append(element('span', '', 'Stays in this tab'), submit);
  paste.append(heading, field, pasteFooter);
  paste.addEventListener('close', () => {
    field.value = '';
    submit.disabled = true;
  });

  const menu = element('div', 'popover menu');
  open.popoverTargetElement = menu;
  open.append(icon(ChevronDown, 14));
  menu.popover = 'auto';
  menu.setAttribute('role', 'region');
  menu.setAttribute('aria-label', 'Open a document');
  function entry(label: string, glyph: IconNode, action: () => void) {
    menu.append(
      button(
        label,
        glyph,
        () => {
          menu.hidePopover();
          action();
        },
        true,
      ),
    );
  }
  const settings = () => {
    void chrome.runtime.sendMessage('file-settings');
  };
  entry('Open file', FolderOpen, () => picker.click());
  entry('Paste Markdown', ClipboardPaste, () => paste.showModal());
  entry('Read example', BookOpen, () => example());
  entry('File access settings', ArrowUpRight, settings);

  const cover = element('img', 'welcome-art');
  cover.alt = '';
  cover.src = 'coast.svg';
  const homeActions = element('div', 'row home-actions');
  const choose = button('Open file', FolderOpen, () => picker.click(), true);
  choose.classList.add('primary');
  homeActions.append(
    choose,
    button('Paste Markdown', ClipboardPaste, () => paste.showModal(), true),
  );
  const demo = button('Read example', BookOpen, () => example(), true);
  demo.classList.add('text-link');
  const access = await chrome.extension.isAllowedFileSchemeAccess();
  const tip = element('div', 'access-tip');
  tip.append(icon(access ? Check : LockKeyhole, 16));
  if (access) {
    tip.append('Local .md files open automatically in Brave.');
  } else {
    tip.append(
      'To open local files directly in Brave, turn on ',
      button('Allow access to file URLs', ArrowUpRight, settings, true),
    );
  }
  welcome.append(
    cover,
    element('h1', '', 'Open a Markdown file'),
    element('p', '', 'Drop a file anywhere in this tab, or choose how to open it.'),
    homeActions,
    demo,
    tip,
  );

  const overlay = element('div', 'drop');
  overlay.hidden = true;
  overlay.append(icon(FileUp, 38), 'Drop a Markdown file to open it');
  let depth = 0;
  function resetDrop() {
    overlay.hidden = true;
    depth = 0;
  }
  window.addEventListener('dragenter', (event) => {
    if (!event.dataTransfer?.types.includes('Files')) return;
    event.preventDefault();
    depth++;
    overlay.hidden = false;
  });
  window.addEventListener('dragover', (event) => {
    if (!event.dataTransfer?.types.includes('Files')) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
  });
  window.addEventListener('dragleave', () => {
    if (--depth <= 0) resetDrop();
  });
  window.addEventListener('drop', (event) => {
    event.preventDefault();
    resetDrop();
    if (paste.open) paste.close();
    void load(event.dataTransfer?.files[0]);
  });
  window.addEventListener('paste', (event) => {
    if (paste.open || welcome.hidden) return;
    const source = event.clipboardData?.getData('text/plain');
    if (source?.trim()) {
      event.preventDefault();
      present({ name: 'pasted.md', source });
    }
  });
  document.body.append(menu, picker, paste, overlay, message);
  if (new URLSearchParams(location.search).has('example')) example(true);
}

void start();
