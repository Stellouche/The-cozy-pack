import {defineRouting} from 'next-intl/routing';

export const routing = defineRouting({
  locales: ['en', 'fr', 'ro'],
  defaultLocale: 'en',
  localeDetection: false,
  alternateLinks: false,
});
