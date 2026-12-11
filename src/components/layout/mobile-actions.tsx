import {useTranslations} from 'next-intl';
import {Link} from '@/i18n/navigation';
import styles from './mobile-actions.module.css';

export function MobileActions() {
  const t = useTranslations('home');

  return (
    <nav className={styles.bar} aria-label={t('quickActions')}>
      <a className="button button-outline" href="#contact">{t('contact')}</a>
      <Link className="button" href="/booking">{t('heroAction')}</Link>
    </nav>
  );
}
