import {
  AArrowDown,
  AArrowUp,
  ALargeSmall,
  Check,
  Monitor,
  Moon,
  RotateCcw,
  Sun,
  SunDim,
  type IconNode,
} from 'lucide';
import { button, element, icon } from './ui';

const themes = ['system', 'light', 'sepia', 'dark'] as const;
const widths = ['compact', 'regular', 'wide'] as const;
const faces = ['sans', 'serif'] as const;

interface Settings {
  theme: (typeof themes)[number];
  width: (typeof widths)[number];
  face: (typeof faces)[number];
  size: number;
}

// Scale the 17px design size with the browser's default font size so larger defaults carry over.
const base = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
const defaults: Settings = {
  theme: 'system',
  width: 'regular',
  face: 'sans',
  size: Math.min(24, Math.max(14, Math.round((base * 17) / 16))),
};

function validate(settings: Partial<Settings> | undefined): Settings {
  return {
    theme: themes.find((value) => value === settings?.theme) ?? defaults.theme,
    face: faces.find((value) => value === settings?.face) ?? defaults.face,
    width: widths.find((value) => value === settings?.width) ?? defaults.width,
    size:
      settings && Number.isInteger(settings.size) && settings.size! >= 14 && settings.size! <= 24
        ? settings.size!
        : defaults.size,
  };
}

export async function appearance() {
  const stored = await chrome.storage.local
    .get('appearance')
    .catch(() => ({}) as Record<string, unknown>);
  let settings = validate(stored.appearance as Partial<Settings>);
  const prefersDark = matchMedia('(prefers-color-scheme: dark)');

  const toggle = button('Reading preferences', ALargeSmall, () => {});
  const panel = element('div', 'popover appearance');
  panel.popover = 'auto';
  panel.setAttribute('role', 'region');
  panel.setAttribute('aria-label', 'Reading preferences');
  toggle.popoverTargetElement = panel;
  const title = element('div', 'row between');
  const reset = button('Reset preferences', RotateCcw, () => change(defaults));
  title.append(element('strong', '', 'Reading preferences'), reset);
  panel.append(title);

  const steps = element('div', 'row stepper');
  const size = element('output');
  const smaller = button('Decrease font size', AArrowDown, () =>
    change({ size: settings.size - 1 }),
  );
  const larger = button('Increase font size', AArrowUp, () => change({ size: settings.size + 1 }));
  steps.append(smaller, size, larger);
  const fontSize = element('div', 'row between');
  fontSize.append(element('span', 'caption', 'Text size'), steps);

  function choices<T extends 'theme' | 'width' | 'face'>(
    key: T,
    title: string,
    values: readonly Settings[T][],
    shapes?: IconNode[],
  ) {
    const group = element('fieldset', key);
    group.append(element('legend', 'caption', title));
    const row = element('div', 'choice-row');
    values.forEach((value, index) => {
      const option = element('button', 'choice');
      option.dataset[key] = value;
      const label = value[0]!.toUpperCase() + value.slice(1);
      if (shapes?.[index]) option.append(icon(shapes[index], 19));
      option.append(label);
      if (key === 'face') option.append(icon(Check, 14));
      option.addEventListener('click', () => change({ [key]: value }));
      row.append(option);
    });
    group.append(row);
    panel.append(group);
  }
  choices('theme', 'Theme', themes, [Monitor, Sun, SunDim, Moon]);
  choices('face', 'Typeface', faces);
  panel.append(fontSize);
  choices('width', 'Page width', widths);

  function apply() {
    const root = document.documentElement;
    const { theme, face, width } = settings;
    root.dataset.theme = theme === 'system' ? (prefersDark.matches ? 'dark' : 'light') : theme;
    root.dataset.face = face;
    root.dataset.width = width;
    root.style.setProperty('--text-size', `${settings.size}px`);
    for (const option of panel.querySelectorAll<HTMLButtonElement>('.choice')) {
      const selected =
        option.dataset.theme === theme ||
        option.dataset.width === width ||
        option.dataset.face === face;
      option.setAttribute('aria-pressed', String(selected));
    }
    size.textContent = `${settings.size} px`;
    smaller.disabled = settings.size <= 14;
    larger.disabled = settings.size >= 24;
  }

  function change(update: Partial<Settings>) {
    settings = validate({ ...settings, ...update });
    apply();
    void chrome.storage.local.set({ appearance: settings }).catch(() => {});
  }

  prefersDark.addEventListener('change', apply);
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes.appearance) {
      settings = validate(changes.appearance.newValue as Partial<Settings>);
      apply();
    }
  });
  apply();
  return { toggle, panel };
}
