import sans from '@fontsource-variable/inter/files/inter-latin-wght-normal.woff2';
import mono from '@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2';
import serif from '@fontsource-variable/source-serif-4/files/source-serif-4-latin-wght-normal.woff2';
import italic from '@fontsource-variable/source-serif-4/files/source-serif-4-latin-wght-italic.woff2';

// Share the same local font bytes across ordinary tabs and extension pages.
// No web-accessible resources or network requests are needed.
export function registerFonts() {
  for (const face of [
    new FontFace('Inter', sans, { weight: '100 900' }),
    new FontFace('Source Serif 4', serif, { weight: '200 900' }),
    new FontFace('Source Serif 4', italic, { weight: '200 900', style: 'italic' }),
    new FontFace('JetBrains Mono', mono, { weight: '100 800' }),
  ]) {
    document.fonts.add(face);
  }
}
