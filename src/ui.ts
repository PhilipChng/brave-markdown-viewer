import { createElement, type IconNode, Check, Copy } from 'lucide';

export function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

export function icon(shape: IconNode, size = 18) {
  const svg = createElement(shape);
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('stroke-width', '1.8');
  svg.setAttribute('aria-hidden', 'true');
  return svg;
}

export function button(label: string, shape: IconNode, action: () => void, withText = false) {
  const control = element('button', withText ? 'button' : 'button icon-button');
  control.type = 'button';
  control.title = label;
  control.setAttribute('aria-label', label);
  control.append(icon(shape));
  if (withText) control.append(element('span', '', label));
  control.addEventListener('click', action);
  return control;
}

export function copyButton(value: string, label: string) {
  let resetTimer: number;
  const control = button(
    label,
    Copy,
    async () => {
      let copied = false;
      try {
        await navigator.clipboard.writeText(value);
        copied = true;
      } catch {
        // Plain HTTP pages may not expose the Clipboard API.
        const field = element('textarea', 'visually-hidden');
        field.value = value;
        document.body.append(field);
        field.select();
        try {
          copied = document.execCommand('copy');
        } catch {
          copied = false;
        } finally {
          field.remove();
          control.focus({ preventScroll: true });
        }
      }
      control.replaceChildren(icon(copied ? Check : Copy, 15), copied ? 'Copied' : 'Copy failed');
      clearTimeout(resetTimer);
      resetTimer = window.setTimeout(() => control.replaceChildren(icon(Copy, 15), 'Copy'), 1800);
    },
    true,
  );
  control.replaceChildren(icon(Copy, 15), 'Copy');
  control.classList.add('copy');
  control.setAttribute('aria-live', 'polite');
  return control;
}
