import {legalPaths} from './legal-paths';

export const publicPages = ['/', legalPaths.privacy, legalPaths.terms] as const;
export type SitePage = (typeof publicPages)[number] | '/booking';

function publicOrigin(input: string | undefined) {
  if (!input) return null;
  try {
    const url = new URL(input);
    if (url.protocol !== 'https:' || url.username || url.password || url.pathname !== '/' ||
      url.search || url.hash || !url.hostname.includes('.') || url.hostname.endsWith('.localhost') ||
      /^(?:\d{1,3}\.){3}\d{1,3}$/.test(url.hostname)) return null;
    return url.origin;
  } catch {
    return null;
  }
}

export function siteConfig(env = process.env) {
  const origin = publicOrigin(env.SITE_URL);
  const productionDeployment = (!env.VERCEL_ENV || env.VERCEL_ENV === 'production') &&
    (!env.CONTEXT || env.CONTEXT === 'production');
  const indexable = Boolean(origin && env.NODE_ENV === 'production' && env.SITE_INDEXABLE === '1' && productionDeployment);
  return {origin, indexable};
}

export function publicRequest(host: string | null) {
  const {origin, indexable} = siteConfig();
  return Boolean(indexable && origin && host?.toLowerCase() === new URL(origin).host);
}
