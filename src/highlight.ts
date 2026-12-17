import DOMPurify from 'dompurify';
import hljs from 'highlight.js/lib/core';
import bash from 'highlight.js/lib/languages/bash';
import c from 'highlight.js/lib/languages/c';
import cpp from 'highlight.js/lib/languages/cpp';
import csharp from 'highlight.js/lib/languages/csharp';
import css from 'highlight.js/lib/languages/css';
import diff from 'highlight.js/lib/languages/diff';
import go from 'highlight.js/lib/languages/go';
import java from 'highlight.js/lib/languages/java';
import javascript from 'highlight.js/lib/languages/javascript';
import json from 'highlight.js/lib/languages/json';
import kotlin from 'highlight.js/lib/languages/kotlin';
import lua from 'highlight.js/lib/languages/lua';
import markdown from 'highlight.js/lib/languages/markdown';
import php from 'highlight.js/lib/languages/php';
import python from 'highlight.js/lib/languages/python';
import ruby from 'highlight.js/lib/languages/ruby';
import rust from 'highlight.js/lib/languages/rust';
import sql from 'highlight.js/lib/languages/sql';
import swift from 'highlight.js/lib/languages/swift';
import typescript from 'highlight.js/lib/languages/typescript';
import xml from 'highlight.js/lib/languages/xml';
import yaml from 'highlight.js/lib/languages/yaml';
import { copyButton, element } from './ui';

const languages = {
  bash,
  c,
  cpp,
  csharp,
  css,
  diff,
  go,
  java,
  javascript,
  json,
  kotlin,
  lua,
  markdown,
  php,
  python,
  ruby,
  rust,
  sql,
  swift,
  typescript,
  xml,
  yaml,
};
for (const [name, language] of Object.entries(languages)) {
  hljs.registerLanguage(name, language);
}
hljs.registerAliases(['shell', 'zsh'], { languageName: 'bash' });

// Keep unknown languages and large blocks as plain text. Highlighting must preserve every character.
export function highlight(code: HTMLElement, language: string) {
  const text = code.textContent ?? '';
  if (!language || text.length > 50_000 || !hljs.getLanguage(language)) return;
  const highlighted = hljs.highlight(text, { language, ignoreIllegals: true });
  const markup = DOMPurify.sanitize(highlighted.value, {
    RETURN_DOM_FRAGMENT: true,
    ALLOWED_TAGS: ['span'],
    ALLOWED_ATTR: ['class'],
  });
  if (markup && markup.textContent === text) code.replaceChildren(markup);
}

export function decorateCode(fragment: DocumentFragment) {
  for (const code of fragment.querySelectorAll<HTMLElement>('pre > code')) {
    const pre = code.parentElement!;
    const text = code.textContent ?? '';
    const language = code.className.match(/^language-([\w.+#-]{1,32})$/)?.[1] ?? '';

    highlight(code, language);

    const frame = element('div', 'code-frame');
    const bar = element('div', 'code-bar');
    bar.append(
      element('span', 'language', language || 'Code'),
      copyButton(text.replace(/\n$/, ''), 'Copy code'),
    );
    pre.replaceWith(frame);
    frame.append(bar, pre);
  }
}
