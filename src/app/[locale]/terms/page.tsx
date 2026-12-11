import {hasLocale} from 'next-intl';
import {notFound} from 'next/navigation';
import {LegalPage, legalMetadata} from '@/components/legal/legal-page';
import {routing} from '@/i18n/routing';

type Props = PageProps<'/[locale]/terms'>;

export async function generateMetadata({params}: Props) {
  const {locale} = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  return legalMetadata(locale, 'terms');
}

export default async function TermsPage({params}: Props) {
  const {locale} = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  return <LegalPage locale={locale} kind="terms" />;
}
