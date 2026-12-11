import {hasLocale} from 'next-intl';
import {getTranslations, setRequestLocale} from 'next-intl/server';
import {notFound} from 'next/navigation';
import {HowItWorks, Services} from '@/components/home/care';
import {Faq} from '@/components/home/faq';
import {Hero} from '@/components/home/hero';
import {Differences, Meet} from '@/components/home/meet';
import {Footer} from '@/components/layout/footer';
import {Header} from '@/components/layout/header';
import {MobileActions} from '@/components/layout/mobile-actions';
import {routing} from '@/i18n/routing';
import {contactConfig} from '@/lib/contact';
import {pageMetadata} from '@/lib/site-metadata';
import {siteConfig} from '@/lib/site-config';

type Props = PageProps<'/[locale]'>;

export async function generateMetadata({params}: Props) {
  const {locale} = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const t = await getTranslations({locale, namespace: 'site'});
  const home = await getTranslations({locale, namespace: 'home'});
  return pageMetadata({locale, path: '/', title: t('title'), description: t('description'), imageAlt: home('fieldAlt')});
}

export default async function HomePage({params}: Props) {
  const {locale} = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const {origin} = siteConfig();
  const t = await getTranslations('site');
  const structuredData = origin && {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': origin + '/#the-cozy-pack',
    name: 'The Cozy Pack',
    url: origin,
    description: t('description'),
    email: contactConfig.email,
    areaServed: {'@type': 'Place', name: 'Sânpetru, Brașov, România'},
  };

  return (
    <>
      {structuredData && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{__html: JSON.stringify(structuredData).replace(/</g, '\\u003c')}} />
      )}
      <Header locale={locale} />
      <main id="main" tabIndex={-1}>
        <Hero />
        <Differences />
        <Services />
        <Meet />
        <HowItWorks />
        <Faq />
      </main>
      <Footer />
      <MobileActions />
    </>
  );
}
