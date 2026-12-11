import type {Metadata} from 'next';
import {hasLocale, NextIntlClientProvider} from 'next-intl';
import {getMessages, getTranslations, setRequestLocale} from 'next-intl/server';
import {notFound} from 'next/navigation';
import {BookingForm} from '@/components/booking/booking-form';
import styles from '@/components/booking/booking.module.css';
import {Footer} from '@/components/layout/footer';
import {Header} from '@/components/layout/header';
import {routing} from '@/i18n/routing';
import {bookingTimeZone, isBookingService} from '@/lib/booking';
import {bookingSettings} from '@/lib/server/booking-settings';
import {pageMetadata} from '@/lib/site-metadata';

type Props = PageProps<'/[locale]/booking'>;

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const {locale} = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const t = await getTranslations({locale, namespace: 'booking'});
  const home = await getTranslations({locale, namespace: 'home'});
  return pageMetadata({locale, path: '/booking', title: t('seoTitle') + ' | The Cozy Pack', description: t('seoDescription'), imageAlt: home('fieldAlt')});
}

export default async function BookingPage({params, searchParams}: Props) {
  const {locale} = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const {service} = await searchParams;
  const initialService = isBookingService(service) ? service : undefined;
  const t = await getTranslations('booking');
  const home = await getTranslations('home');
  const messages = await getMessages();
  const services = {
    overnight: {label: t('services.overnight'), description: home('overnightText')},
    daycare: {label: t('services.daycare'), description: home('daycareText')},
    walk: {label: t('services.walk'), description: home('walkText')},
    visit: {label: t('services.visit'), description: home('visitText')},
  };

  return (
    <>
      <Header locale={locale} booking={{service: initialService}} />
      <main id="main" className={styles.main} tabIndex={-1}>
        <div className={`wrap ${styles.content}`}>
          <p className={styles.eyebrow}>{t('eyebrow')}</p>
          <h1>{t('pageTitle')}</h1>
          <p className={styles.intro}>{t('intro')}</p>
          <NextIntlClientProvider messages={{booking: messages.booking}} timeZone={bookingTimeZone}>
            <BookingForm key={initialService ?? 'booking'} initialService={initialService} services={services}
              mode={bookingSettings()?.mode ?? {kind: 'demo'}} />
          </NextIntlClientProvider>
        </div>
      </main>
      <Footer home={`/${locale}`} />
    </>
  );
}
