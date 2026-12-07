// One line-icon set for the whole site. Icons are plain SVG strings so the
// same definitions serve Astro templates (`set:html`) and Solid islands
// (`innerHTML`). Every icon is drawn on a 24x24 grid with `currentColor`
// strokes, so it follows the surrounding text colour in both themes.

const PATHS = {
  // environments
  web: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.500 5.700 12 3z"/>',
  mobile: '<rect x="7" y="2.500" width="10" height="19" rx="2.200"/><path d="M11 18h2"/>',
  desktop: '<rect x="3" y="4" width="18" height="12" rx="1.800"/><path d="M8.500 20h7M12 16v4"/>',
  general: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M9 9v11"/>',
  // paper sources
  arxiv: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
  openreview: '<path d="M21 15a2 2 0 0 1-2 2H8l-4 4V5a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2z"/>',
  publisher: '<path d="M12 7v13"/><path d="M3 5h6a3 3 0 0 1 3 3 3 3 0 0 1 3-3h6v13h-6a3 3 0 0 0-3 2 3 3 0 0 0-3-2H3z"/>',
  homepage: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10M10 20v-6h4v6"/>',
  code: '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M13.500 5l-3 14"/>',
  dataset: '<ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v6c0 1.700 3.600 3 8 3s8-1.300 8-3V6"/><path d="M4 12v6c0 1.700 3.600 3 8 3s8-1.300 8-3v-6"/>',
  external: '<path d="M7 17L17 7M9 7h8v8"/>',
  // metadata labels
  institution: '<path d="M3 21h18M5 21V10M9.500 21V10M14.500 21V10M19 21V10M12 3l9 5H3z"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
  tag: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.500" cy="8.500" r="1.200"/>',
  // general UI
  search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.500-4.500"/>',
  arrowRight: '<path d="M5 12h14M13 6l6 6-6 6"/>',
} as const;

export type IconName = keyof typeof PATHS;

/** Full `<svg>` markup for an icon, sized in CSS pixels. */
export function iconSvg(name: IconName, size = 16, className = ''): string {
  const cls = className ? ` class="${className}"` : '';
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"${cls}>${PATHS[name]}</svg>`;
}
