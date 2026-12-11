import type {Locale} from 'next-intl';
import type {ReactNode} from 'react';
import {getTranslations, setRequestLocale} from 'next-intl/server';
import {Footer} from '@/components/layout/footer';
import {Header} from '@/components/layout/header';
import {Link} from '@/i18n/navigation';
import {bookingRateLabel} from '@/i18n/booking-prices';
import {bookingServices} from '@/lib/booking';
import {bookingPricing, type BookingService} from '@/lib/booking-pricing';
import {contactConfig} from '@/lib/contact';
import {legalPaths, type LegalPageKind} from '@/lib/legal-paths';
import {pageMetadata} from '@/lib/site-metadata';
import styles from './legal.module.css';

const privacySections = ['identity', 'data', 'purposes', 'delivery', 'retention', 'cookies', 'transfers', 'rights'] as const;
const termsSections = ['services', 'rates', 'confirmation', 'compatibility', 'care', 'travel', 'cancellation', 'payment'] as const;

export async function legalMetadata(locale: Locale, kind: LegalPageKind) {
  const t = await getTranslations({locale, namespace: `legal.${kind}`});
  const home = await getTranslations({locale, namespace: 'home'});
  return pageMetadata({
    locale, path: legalPaths[kind], title: `${t('title')} | The Cozy Pack`,
    description: t('description'), imageAlt: home('fieldAlt'),
  });
}

export async function LegalPage({locale, kind}: {locale: Locale; kind: LegalPageKind}) {
  setRequestLocale(locale);
  const t = await getTranslations('legal');
  const booking = await getTranslations('booking');
  const email = contactConfig.email;
  const privacyLinks = {
    contact: () => email ? <a href={`mailto:${email}`}>{email}</a> : null,
    gdpr: (text: ReactNode) => <a href="https://eur-lex.europa.eu/eli/reg/2016/679/oj">{text}</a>,
    authority: (text: ReactNode) => <a href="https://www.dataprotection.ro/">{text}</a>,
    google: (text: ReactNode) => <a href="https://policies.google.com/privacy">{text}</a>,
    transfers: (text: ReactNode) => <a href="https://policies.google.com/privacy/frameworks">{text}</a>,
    cloudflare: (text: ReactNode) => <a href="https://developers.cloudflare.com/turnstile/reference/turnstile-privacy-addendum/">{text}</a>,
  };
  return (
    <>
      <Header locale={locale} legal={kind} />
      <main id="main" className={styles.main} tabIndex={-1}>
        <article className={`wrap ${styles.content}`} aria-labelledby="legal-title">
          <h1 id="legal-title">{t(`${kind}.title`)}</h1>
          <p className={styles.intro}>{t(`${kind}.intro`)}</p>
          {kind === 'privacy' ? privacySections.map((section) => (
            <section key={section} className={styles.section}>
              <h2>{t(`privacy.sections.${section}.title`)}</h2>
              <p>{t.rich(`privacy.sections.${section}.text`, privacyLinks)}</p>
            </section>
          )) : termsSections.map((section) => (
            <section key={section} className={styles.section}>
              <h2>{t(`terms.sections.${section}.title`)}</h2>
              {section === 'rates' && (
                <dl className={styles.rates}>
                  {(Object.keys(bookingServices) as BookingService[]).map((service) => (
                    <div key={service}>
                      <dt>{booking(`services.${service}`)}</dt>
                      <dd>{bookingRateLabel(booking, service)}</dd>
                    </div>
                  ))}
                </dl>
              )}
              <p>{t.rich(`terms.sections.${section}.text`, {
                contact: () => email ? <a href={`mailto:${email}`}>{email}</a> : null,
                grace: bookingPricing.overtime.graceMinutes, rate: bookingPricing.overtime.hourlyPrice,
                cap: bookingPricing.overnight.extraCap, hours: bookingPricing.cancellationHours,
                limit: bookingPricing.overnight.includedHours,
              })}</p>
            </section>
          ))}
          <section className={`${styles.section} ${styles.pending}`}>
            <h2>{t('pending')}</h2>
            <p>{t(`${kind}.pending`)}</p>
          </section>
          <p className={styles.back}><Link href="/">{t('back')}</Link></p>
        </article>
      </main>
      <Footer home={`/${locale}`} />
    </>
  );
}
