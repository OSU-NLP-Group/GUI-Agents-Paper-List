import type { IconName } from './icons';

export interface SourceAction {
  key: string;
  label: string;
  icon: IconName;
  url: string;
}

// The first source present becomes the primary "open paper" button, so this
// order is the canonical `link` priority: arXiv, then OpenReview, then the
// publisher's page, then the project homepage. Code and dataset come last.
const SOURCE_DEFINITIONS: Array<Omit<SourceAction, 'url'>> = [
  { key: 'arxiv',          label: 'arXiv',      icon: 'arxiv' },
  { key: 'openreview',     label: 'OpenReview', icon: 'openreview' },
  { key: 'publisher_page', label: 'Publisher',  icon: 'publisher' },
  { key: 'homepage',       label: 'Homepage',   icon: 'homepage' },
  { key: 'code',           label: 'Code',       icon: 'code' },
  { key: 'dataset',        label: 'Dataset',    icon: 'dataset' },
];

export function buildSourceActions(
  sources: Record<string, string | undefined>,
  fallbackUrl?: string,
): SourceAction[] {
  const present = SOURCE_DEFINITIONS
    .filter((source) => sources[source.key])
    .map((source) => ({ ...source, url: sources[source.key]! }));

  if (present.length > 0) return present;
  if (fallbackUrl) {
    return [{ key: 'link', label: 'Open paper', icon: 'external', url: fallbackUrl }];
  }
  return [];
}
