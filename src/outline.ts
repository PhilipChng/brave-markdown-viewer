import { ArrowUp, Clock3, List, PanelLeft, X } from 'lucide';
import type { Heading } from './markdown';
import { button, element, icon } from './ui';

function wordCount(source: string) {
  // Count CJK characters separately so prose without whitespace still has a reading estimate.
  const units = source.match(
    /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]|[[\p{L}\p{N}]&&[^\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]]+/gv,
  );
  return units?.length ?? 0;
}

export function outline() {
  const aside = element('aside', 'outline');
  const title = element('div', 'outline-title row');
  const nav = element('nav');
  nav.setAttribute('aria-label', 'Table of contents');
  const backdrop = element('button', 'backdrop');
  backdrop.tabIndex = -1;
  backdrop.setAttribute('aria-label', 'Close outline');
  const mobile = matchMedia('(max-width: 900px)');
  const toggle = button('Toggle outline', PanelLeft, () => setOpen(!isOpen));
  const close = button('Close outline', X, () => setOpen(false));
  title.append(icon(List, 17), 'Contents', close);

  const footer = element('div', 'outline-footer');
  const stats = element('div', 'stats row');
  const top = button('Back to top', ArrowUp, () => window.scrollTo(0, 0));
  const percent = element('span');
  const bar = element('progress');
  bar.max = 100;
  bar.setAttribute('aria-label', 'Reading progress');
  const progress = element('div', 'row between');
  progress.append(percent, top);
  footer.append(stats, progress, bar);
  aside.append(title, nav, footer);
  let isOpen = false;
  let desktopOpen = true;
  let available = false;
  let links: { heading: Heading; link: HTMLAnchorElement }[] = [];
  let current: HTMLAnchorElement | undefined;

  function setOpen(value: boolean) {
    isOpen = value && available;
    if (!mobile.matches && available) desktopOpen = isOpen;
    document.body.classList.toggle('show-outline', isOpen);
    toggle.setAttribute('aria-expanded', String(isOpen));
    aside.hidden = !isOpen;
    backdrop.hidden = !isOpen || !mobile.matches;
    if (mobile.matches && isOpen) close.focus({ preventScroll: true });
    else if (aside.contains(document.activeElement)) toggle.focus({ preventScroll: true });
    if (isOpen) schedule();
  }

  function visible(show: boolean) {
    available = show && links.length > 0;
    toggle.hidden = !available;
    setOpen(available && !mobile.matches && desktopOpen);
  }

  function update(headings: Heading[], text: string) {
    nav.replaceChildren();
    current = undefined;
    const first = headings.reduce((min, item) => Math.min(min, item.level), 6);
    links = headings.map((heading) => {
      const link = element('a', 'outline-link', heading.title);
      link.href = '#' + encodeURIComponent(heading.node.id);
      link.dataset.depth = String(heading.level - first);
      link.addEventListener('click', () => {
        if (mobile.matches) setOpen(false);
      });
      nav.append(link);
      return { heading, link };
    });
    const words = wordCount(text);
    stats.replaceChildren(
      icon(Clock3, 14),
      `${Math.max(1, Math.ceil(words / 220))} min read`,
      element('span', '', '·'),
      `${words.toLocaleString('en')} ${words === 1 ? 'word' : 'words'}`,
    );
    visible(true);
  }

  function track() {
    if (!isOpen) return;
    const max = document.documentElement.scrollHeight - innerHeight;
    const atEnd = max > 0 && scrollY >= max - 1;
    const value = max <= 0 || atEnd ? 100 : Math.round((100 * Math.max(0, scrollY)) / max);
    bar.value = value;
    percent.textContent = `${value}% read`;

    // Heading positions are ordered. Binary search keeps long outlines responsive.
    let lo = 0;
    let hi = links.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (links[mid]!.heading.node.getBoundingClientRect().top <= 125) lo = mid + 1;
      else hi = mid;
    }
    const anchored =
      (atEnd || max <= 0) && location.hash
        ? links.find(({ link }) => link.hash === location.hash)
        : undefined;
    const target =
      anchored && anchored.heading.node.getBoundingClientRect().top >= 56
        ? anchored.link
        : links[atEnd ? links.length - 1 : Math.max(0, lo - 1)]?.link;
    if (target === current) return;
    current?.removeAttribute('aria-current');
    current = target;
    if (!target) return;
    target.setAttribute('aria-current', 'location');
    const offset = target.offsetTop - nav.scrollTop;
    if (offset < 0 || offset + target.offsetHeight > nav.clientHeight) {
      nav.scrollTop = target.offsetTop - nav.clientHeight / 2;
    }
  }

  let frame = 0;
  function schedule() {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      track();
    });
  }

  backdrop.addEventListener('click', () => setOpen(false));
  mobile.addEventListener('change', () => setOpen(!mobile.matches && desktopOpen));
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && mobile.matches && isOpen) setOpen(false);
  });
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  window.addEventListener('hashchange', schedule);
  new ResizeObserver(schedule).observe(document.body);
  visible(false);
  return { aside, backdrop, toggle, update, visible };
}
