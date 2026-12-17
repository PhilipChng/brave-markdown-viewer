import { mount } from './viewer';
export { mount };

export function preview(manual: boolean): boolean {
  if (!document.body) return false;
  if (document.body.hasAttribute('data-markshore')) {
    if (manual)
      document.querySelector<HTMLButtonElement>('.view-switch [aria-pressed=false]')?.click();
    return true;
  }

  const markdown = /^text\/(?:x-)?markdown$/.test(document.contentType);
  const plain = document.contentType === 'text/plain';
  if (!markdown && !plain) return false;

  let path = location.pathname;
  try {
    path = decodeURIComponent(path);
  } catch {
    // A literal '%' in a path should not prevent opening the file.
  }
  if (!manual && !/\.(?:md|markdown|mdown|mkdn?|mdtxt)$/i.test(path)) return false;
  const pre = document.querySelector('body > pre:only-child');
  if (!pre) return false;

  // Keep the original URL for anchors and relative files. Never fetch the document again.
  void mount({
    name: path.split('/').pop() || 'document.md',
    source: pre.textContent ?? '',
    base: location.href,
  });
  return true;
}
