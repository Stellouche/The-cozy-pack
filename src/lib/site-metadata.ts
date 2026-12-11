import type {Metadata} from 'next';
import type {Locale} from 'next-intl';
import {routing} from '../i18n/routing';
import {siteConfig, type SitePage} from './site-config';

const socialLocale = {en: 'en_GB', fr: 'fr_FR', ro: 'ro_RO'};

export function localizedPath(locale: Locale, path: SitePage) {
  return `/${locale}${path === '/' ? '' : path}`;
}

export function languageAlternates(origin: string, path: SitePage) {
  return Object.fromEntries([
    ...routing.locales.map((locale) => [locale, origin + localizedPath(locale, path)]),
    ['x-default', origin + localizedPath(routing.defaultLocale, path)],
  ]);
}

export function pageMetadata({locale, path, title, description, imageAlt}: {
  locale: Locale; path: SitePage; title: string; description: string; imageAlt: string;
}): Metadata {
  const {origin, indexable} = siteConfig();
  const url = origin ? origin + localizedPath(locale, path) : undefined;
  const image = origin ? {
    url: origin + '/images/stock/field.jpg', width: 1200, height: 800, alt: imageAlt,
  } : undefined;
  return {
    title,
    description,
    icons: {icon: '/favicon.ico'},
    alternates: origin ? {canonical: url, languages: languageAlternates(origin, path)} : undefined,
    robots: path === '/booking' || !indexable ? {index: false, follow: false} : undefined,
    openGraph: {
      type: 'website', siteName: 'The Cozy Pack', title, description, url,
      locale: socialLocale[locale],
      alternateLocale: routing.locales.filter((other) => other !== locale).map((other) => socialLocale[other]),
      images: image ? [image] : undefined,
    },
    twitter: {card: 'summary_large_image', title, description, images: image ? [image] : undefined},
  };
}
