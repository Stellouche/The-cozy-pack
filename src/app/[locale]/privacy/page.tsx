import {hasLocale} from 'next-intl';
import {notFound} from 'next/navigation';
import {LegalPage, legalMetadata} from '@/components/legal/legal-page';
import {routing} from '@/i18n/routing';

type Props = PageProps<'/[locale]/privacy'>;

export async function generateMetadata({params}: Props) {
  const {locale} = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  return legalMetadata(locale, 'privacy');
}

export default async function PrivacyPage({params}: Props) {
  const {locale} = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  return <LegalPage locale={locale} kind="privacy" />;
}
