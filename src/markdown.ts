import DOMPurify from 'dompurify';
import GithubSlugger from 'github-slugger';
import {
  CircleAlert,
  Info,
  Lightbulb,
  Image as ImageIcon,
  TriangleAlert,
  OctagonAlert,
} from 'lucide';
import { Marked } from 'marked';
import footnotes from 'marked-footnote';
import { decorateCode } from './highlight';
import { button, element, icon } from './ui';

export interface DocumentInfo {
  name: string;
  source: string;
  /** Only browser-opened documents have a base for relative links. */
  base?: string;
  example?: boolean;
}

export interface Heading {
  node: HTMLHeadingElement;
  title: string;
  level: number;
}

function parse(source: string) {
  const parser = new Marked(
    { gfm: true, async: false },
    footnotes({ backRefLabel: 'Back to reference', headingClass: 'visually-hidden' }),
  );
  // Parse into inert template contents so resource URLs never reach a live document.
  const template = document.createElement('template');
  template.innerHTML = parser.parse(source, { async: false });
  const fragment = DOMPurify.sanitize(template.content, {
    RETURN_DOM_FRAGMENT: true,
    ALLOWED_TAGS: [
      'a',
      'p',
      'strong',
      'em',
      'b',
      'i',
      's',
      'u',
      'ins',
      'mark',
      'small',
      'samp',
      'del',
      'kbd',
      'sub',
      'sup',
      'br',
      'hr',
      'ol',
      'ul',
      'li',
      'input',
      'blockquote',
      'code',
      'pre',
      'img',
      'table',
      'thead',
      'tbody',
      'tr',
      'th',
      'td',
      'section',
      'details',
      'summary',
      'h1',
      'h2',
      'h3',
      'h4',
      'h5',
      'h6',
    ],
    ALLOWED_ATTR: [
      'href',
      'title',
      'align',
      'checked',
      'disabled',
      'start',
      'type',
      'src',
      'alt',
      'class',
      'id',
      'open',
      'aria-label',
      'aria-describedby',
    ],
    ALLOW_DATA_ATTR: false,
    ALLOW_ARIA_ATTR: false,
  });
  if (!fragment) throw new Error('Unable to sanitize Markdown');
  // Untrusted HTML must not share styles or controls with the reader UI.
  for (const node of fragment.querySelectorAll('[class]')) {
    if (node.matches('pre > code') && /^language-[\w.+#-]{1,32}$/.test(node.className)) continue;
    if (node.matches('section.footnotes')) node.className = 'footnotes';
    else if (node.matches('section.footnotes > h2#footnote-label'))
      node.className = 'visually-hidden';
    else node.removeAttribute('class');
  }
  for (const node of fragment.querySelectorAll('[id]')) {
    if (!node.id.startsWith('footnote-')) node.removeAttribute('id');
  }
  return fragment;
}

function resolveUrl(value: string, base?: string) {
  try {
    const url = new URL(value, base);
    if (['http:', 'https:', 'mailto:'].includes(url.protocol)) return url;
    if (url.protocol === 'file:' && base?.startsWith('file:') && !url.host) return url;
  } catch {
    // A picked file has no path. It cannot resolve neighboring files.
  }
}

function prepareLinks(fragment: DocumentFragment, base?: string) {
  for (const link of fragment.querySelectorAll('a')) {
    const target = link.getAttribute('href')?.trim();
    if (!target || target.startsWith('#')) continue;
    const url = resolveUrl(target, base);
    if (!url) {
      link.removeAttribute('href');
      link.title = 'Link unavailable. Open the original file in Brave for relative links.';
      continue;
    }
    link.href = url.href;
    link.rel = 'noreferrer noopener';
    // Raw GitHub documents are sandboxed. Only the standalone reader opens new tabs.
    if (!base) link.target = '_blank';
  }
}

function prepareImages(fragment: DocumentFragment, doc: DocumentInfo) {
  const host = doc.base && new URL(doc.base).hostname;
  const github = host === 'raw.githubusercontent.com' || host === 'gist.githubusercontent.com';
  for (const image of fragment.querySelectorAll('img')) {
    const src = image.getAttribute('src') ?? '';
    image.removeAttribute('src');
    image.loading = 'lazy';
    image.referrerPolicy = 'no-referrer';
    const url = src ? resolveUrl(src, doc.base) : undefined;
    if (doc.example && src === 'coast.svg') {
      image.loading = 'eager';
      image.width = 1440;
      image.height = 440;
      image.src = chrome.runtime.getURL('coast.svg');
    } else if (/^data:image\/(?:png|jpeg|gif|webp|avif);base64,[A-Za-z0-9+/=\s]+$/i.test(src)) {
      image.src = src;
    } else if (url?.protocol === 'file:') {
      image.src = url.href;
    } else if (url && ['https:', 'http:'].includes(url.protocol)) {
      const anchor = image.closest('a[href]');
      const alt = image.alt.trim();
      if (anchor) {
        // Linked badges stay compact, keep their original destinations and need no request.
        const label = element('span', 'badge-link');
        label.append(icon(ImageIcon, 14), alt || image.title || url.hostname);
        image.replaceWith(label);
        continue;
      }
      const fallback = element('a', 'load-image');
      fallback.href = url.href;
      fallback.rel = 'noreferrer noopener';
      if (!doc.base) fallback.target = '_blank';
      fallback.append(
        icon(ImageIcon, 15),
        alt || 'Open image',
        element('span', 'image-alt', url.host),
      );
      fallback.title = `Open image on ${url.host}`;
      if (github) {
        // Raw GitHub's response policy blocks embedded images and pop-up windows.
        image.replaceWith(fallback);
        continue;
      }
      const prompt = button(
        `Load image from ${url.host}`,
        ImageIcon,
        () => {
          image.addEventListener('error', () => image.replaceWith(fallback), { once: true });
          image.src = url.href;
          prompt.replaceWith(image);
        },
        true,
      );
      prompt.classList.add('load-image');
      if (alt) prompt.append(element('span', 'image-alt', alt));
      image.replaceWith(prompt);
    } else {
      const alt = element('span', 'image-alt', image.alt || 'Image unavailable');
      alt.title = 'Open the original file in Brave to see relative images.';
      image.replaceWith(alt);
    }
  }
}

const alerts = {
  note: Info,
  tip: Lightbulb,
  important: CircleAlert,
  warning: TriangleAlert,
  caution: OctagonAlert,
};

function decorateQuotes(fragment: DocumentFragment) {
  for (const quote of fragment.querySelectorAll('blockquote')) {
    const paragraph = quote.querySelector('p:first-child');
    const text = paragraph?.firstChild;
    if (!paragraph || !text || text.nodeType !== Node.TEXT_NODE) continue;
    const match = /^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\](?:\n|$)/i.exec(
      text.textContent ?? '',
    );
    if (!match) continue;
    const kind = match[1]!.toLowerCase() as keyof typeof alerts;
    text.textContent = text.textContent!.slice(match[0].length);
    const title = element('div', 'alert-title');
    title.append(icon(alerts[kind], 17), kind);
    quote.className = `alert ${kind}`;
    quote.prepend(title);
    if (!paragraph.textContent?.trim() && !paragraph.children.length) paragraph.remove();
  }
}

export function render(doc: DocumentInfo) {
  const frontMatter = /^---\r?\n([\s\S]*?)\r?\n(?:---|\.\.\.)(?:\r?\n|$)/.exec(doc.source);
  const metadata = frontMatter && /^[\w-]+:\s/m.test(frontMatter[1]!) ? frontMatter : null;
  const fragment = parse(doc.source.slice(metadata?.[0].length ?? 0));
  prepareLinks(fragment, doc.base);
  prepareImages(fragment, doc);
  for (const input of fragment.querySelectorAll('input')) {
    if (input.type !== 'checkbox') {
      input.remove();
      continue;
    }
    input.removeAttribute('src');
    input.disabled = true;
    input.setAttribute('aria-label', input.checked ? 'Completed task' : 'Incomplete task');
    input.closest('li')?.classList.add('task');
  }
  for (const table of fragment.querySelectorAll('table')) {
    const wrap = element('div', 'table-scroll');
    table.replaceWith(wrap);
    wrap.append(table);
  }
  decorateQuotes(fragment);
  decorateCode(fragment);

  const headings: Heading[] = [];
  const slugger = new GithubSlugger();
  for (const node of fragment.querySelectorAll<HTMLHeadingElement>('h1,h2,h3,h4,h5,h6')) {
    if (node.closest('.footnotes')) continue;
    const title = node.textContent?.trim();
    if (!title) continue;
    node.id = slugger.slug(title) || slugger.slug('section');
    headings.push({ node, title, level: Number(node.tagName[1]) });
  }
  if (metadata) {
    const details = element('details', 'metadata');
    details.append(element('summary', '', 'Front matter'), element('pre', '', metadata[1]!));
    fragment.prepend(details);
  }
  return { fragment, headings };
}
