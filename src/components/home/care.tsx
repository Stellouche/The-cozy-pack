import {useTranslations} from 'next-intl';
import {Link} from '@/i18n/navigation';
import {bookingRateLabel} from '@/i18n/booking-prices';
import {bookingServices} from '@/lib/booking';
import {bookingPricing} from '@/lib/booking-pricing';
import styles from './home.module.css';

const services = [
  {name: 'overnight', text: 'overnightText', action: 'overnightAction'},
  {name: 'daycare', text: 'daycareText', action: 'daycareAction'},
  {name: 'walk', text: 'walkText', action: 'walkAction'},
  {name: 'visit', text: 'visitText', action: 'visitAction'},
] as const;

const steps = [
  {label: 'first', title: 'ask', text: 'askText'},
  {label: 'next', title: 'meet', text: 'meetText'},
  {label: 'then', title: 'confirm', text: 'confirmText'},
] as const;

export function HowItWorks() {
  const t = useTranslations('home');

  return (
    <section id="how" className={styles.referenceSection} aria-labelledby="how-title">
      <div className={`wrap ${styles.referenceWrap}`}>
        <p className={styles.sectionEyebrow}>{t('howEyebrow')}</p>
        <h2 id="how-title"><span>{t('howTitle')}</span>{' '}<span>{t('howTitleEnd')}</span></h2>
        <ol className={styles.steps} role="list">
          {steps.map(({label, title, text}) => (
            <li key={title}><small>{t(label)}</small><h3>{t(title)}</h3><p>{t(text)}</p></li>
          ))}
        </ol>
        <Link className="button" href="/booking">{t('heroAction')}</Link>
      </div>
    </section>
  );
}

export function Services() {
  const t = useTranslations('home');
  const booking = useTranslations('booking');

  return (
    <section id="services" className={styles.referenceSection} aria-labelledby="services-title">
      <div className={`wrap ${styles.referenceWrap}`}>
        <div className={styles.sectionHead}>
          <div>
            <p className={styles.sectionEyebrow}>{t('servicesEyebrow')}</p>
            <h2 id="services-title"><span>{t('servicesTitle')}</span>{' '}<span>{t('servicesTitleEnd')}</span></h2>
          </div>
          <p>{t('servicesText')}</p>
        </div>
        <div className={styles.serviceGrid}>
          {services.map(({name, text, action}) => (
            <article key={name} className={styles.service}>
              <div className={styles.serviceIcon} aria-hidden="true">{bookingServices[name].symbol}</div>
              <div>
                <h3>{t(name)}</h3>
                <p>{t(text)}</p>
                <strong>{bookingRateLabel(booking, name)}</strong>
                <Link className={styles.serviceAction} href={{pathname: '/booking', query: {service: name}}}>{t(action)}</Link>
              </div>
            </article>
          ))}
        </div>
        <p className={styles.pricesNote}>
          {t('pricesNote', {grace: bookingPricing.overtime.graceMinutes, rate: bookingPricing.overtime.hourlyPrice, cap: bookingPricing.overnight.extraCap})}
          {' '}{booking('pricing.travelNote')}
        </p>
        <p className={styles.pricesNote}>{t('pricingTerms', {hours: bookingPricing.cancellationHours})}</p>
      </div>
    </section>
  );
}
