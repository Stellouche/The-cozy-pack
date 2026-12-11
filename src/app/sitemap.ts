import type {MetadataRoute} from 'next';
import {headers} from 'next/headers';
import {routing} from '@/i18n/routing';
import {languageAlternates, localizedPath} from '@/lib/site-metadata';
import {publicPages, publicRequest, siteConfig} from '@/lib/site-config';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const {origin} = siteConfig();
  if (!origin || !publicRequest((await headers()).get('host'))) return [];
  return publicPages.flatMap((page) => routing.locales.map((locale) => ({
    url: origin + localizedPath(locale, page),
    alternates: {languages: languageAlternates(origin, page)},
  })));
}
