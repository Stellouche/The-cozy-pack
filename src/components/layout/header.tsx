import {useTranslations, type Locale} from 'next-intl';
import {Link} from '@/i18n/navigation';
import {routing} from '@/i18n/routing';
import type {BookingService} from '@/lib/booking';
import {legalPaths, type LegalPageKind} from '@/lib/legal-paths';
import {Brand} from './brand';
import {MobileMenu} from './mobile-menu';
import styles from './header.module.css';

const links = ['about', 'services', 'how', 'faq', 'contact'] as const;

export function Header({locale, booking, legal}: {locale: Locale; booking?: {service?: BookingService}; legal?: LegalPageKind}) {
  const t = useTranslations('home');
  const home = booking || legal ? `/${locale}` : '';
  const nav = links.map((id) => ({href: `${home}#${id}`, label: t(id)}));

  return (
    <header id="top">
      <a className="skip" href="#main">{t('skip')}</a>
      <div className={styles.location}>{t('topBar')}</div>
      <div className={styles.shell}>
        <div className={`wrap ${styles.row}`}>
          <Brand href={home || undefined} />
          <nav className={styles.desktop} aria-label={t('navLabel')}>
            {nav.map(({href, label}) => <a key={href} href={href}>{label}</a>)}
          </nav>
          <div className={styles.controls}>
            <nav aria-label={t('language')} className={styles.languages}>
              {routing.locales.map((language) => (
                <Link
                  key={language}
                  href={booking ? {pathname: '/booking', query: booking.service ? {service: booking.service} : undefined} : legal ? legalPaths[legal] : '/'}
                  locale={language}
                  lang={language}
                  aria-label={{en: 'English', fr: 'Français', ro: 'Română'}[language]}
                  aria-current={language === locale ? 'page' : undefined}
                >
                  {language.toUpperCase()}
                </Link>
              ))}
            </nav>
            <Link className={`button ${styles.desktopBooking}`} href="/booking">{t('heroAction')}</Link>
            <MobileMenu label={t('menu')} navigationLabel={t('navLabel')} links={nav} />
          </div>
        </div>
      </div>
    </header>
  );
}
