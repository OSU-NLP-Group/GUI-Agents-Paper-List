import { iconSvg, type IconName } from './icons';

export const SITE_TITLE = 'GUI Agents Papers';
export const SITE_DESCRIPTION =
  'A curated, searchable list of research papers on GUI agents — models, frameworks, benchmarks, datasets, and more.';
export const REPO_OWNER = 'OSU-NLP-Group';
export const REPO_NAME = 'GUI-Agents-Paper-List';
export const REPO_URL = `https://github.com/${REPO_OWNER}/${REPO_NAME}`;
export const REPO_RAW_BLOB = `${REPO_URL}/blob/main`;

export const ENV_ORDER = ['Web', 'Mobile', 'Desktop', 'General GUI'] as const;
// Each environment has one icon and one colour across the site. The colours
// match the environment series on the stats page.
export const ENV_ICON: Record<string, IconName> = {
  Web: 'web',
  Mobile: 'mobile',
  Desktop: 'desktop',
  'General GUI': 'general',
};
export const ENV_COLOR_CLASS: Record<string, string> = {
  Web: 'text-[#3057c4] dark:text-[#6b8cf0]',
  Mobile: 'text-[#a6622b] dark:text-[#d49363]',
  Desktop: 'text-[#3f7a55] dark:text-[#7fb39a]',
  'General GUI': 'text-[#8a527e] dark:text-[#c79bd0]',
};

/** Coloured SVG markup for an environment's icon. */
export function envIconSvg(env: string, size = 16): string {
  return iconSvg(ENV_ICON[env] ?? 'general', size, ENV_COLOR_CLASS[env] ?? '');
}

export function buildBrowseUrl(basePath: string, params: Record<string, string | undefined>): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value) query.set(key, value);
  }
  const base = basePath.replace(/\/$/, '');
  const qs = query.toString();
  return qs ? `${base}/papers?${qs}` : `${base}/papers`;
}
