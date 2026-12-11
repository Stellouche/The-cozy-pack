import Image from 'next/image';
import {Link} from '@/i18n/navigation';
import {useTranslations} from 'next-intl';
import {photos} from './photos';
import styles from './home.module.css';

export function Hero() {
  const t = useTranslations('home');

  return (
    <section className={styles.hero} aria-labelledby="hero-title">
      <div className={`wrap ${styles.heroGrid}`}>
        <div className={styles.heroCopy}>
          <p className={styles.eyebrow}>{t('heroEyebrow')}</p>
          <h1 id="hero-title"><span>{t('heroFirst')}</span> <em>{t('heroSecond')}</em></h1>
          <p className={styles.intro}>{t('heroText')}</p>
          <div className={styles.actions}>
            <Link className="button" href="/booking">{t('heroAction')}</Link>
            <a className="button button-outline" href="#about">{t('about')}</a>
          </div>
          <p className={styles.note}>{t('heroNote')}</p>
        </div>
        <figure className={styles.heroPhoto}>
          <div className={styles.heroMedia}>
            <Image src={photos.field.src} alt={t('fieldAlt')} fill sizes="(min-width: 1180px) 514px, (min-width: 850px) 44vw, 92vw" preload />
          </div>
          <p className={styles.badge}><span>{t('heroBadgeFirst')}</span><span>{t('heroBadgeSecond')}</span></p>
        </figure>
      </div>
    </section>
  );
}
