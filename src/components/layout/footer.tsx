import {Languages, Mail, MapPin, Phone} from 'lucide-react';
import {useTranslations} from 'next-intl';
import {Link} from '@/i18n/navigation';
import {contactConfig} from '@/lib/contact';
import {legalPaths} from '@/lib/legal-paths';
import {Brand} from './brand';
import {CopyrightYear} from './copyright-year';
import styles from './footer.module.css';

const exploreLinks = [
  ['services', '#services'],
  ['stella', '#about'],
  ['pack', '#pack-title'],
  ['how', '#how'],
  ['faq', '#faq'],
] as const;

export function Footer({home = ''}: {home?: string}) {
  const t = useTranslations('home.footer');
  const {email, phone, portfolioUrl} = contactConfig;

  return (
    <footer id="contact" className={styles.footer} tabIndex={-1}>
      <div className={`wrap ${styles.content}`}>
        <section aria-labelledby="contact-title">
          <p className={styles.eyebrow}>{t('eyebrow')}</p>
          <h2 id="contact-title">{t('title')}</h2>
          <p className={styles.intro}>{t('intro')}</p>
          <Link href="/booking" className={`button ${styles.primary}`}>{t('booking')}</Link>
        </section>

        <div className={styles.columns}>
          <div className={styles.identity}>
            <Brand href={home || undefined} />
            <p className={styles.tagline}>{t('tagline')}</p>
            <p>{t('description')}</p>
          </div>
          <nav aria-labelledby="footer-explore">
            <h3 id="footer-explore">{t('explore')}</h3>
            <ul className={styles.linkList} role="list">
              {exploreLinks.map(([label, href]) => (
                <li key={label}><a href={home + href}>{t(label)}</a></li>
              ))}
            </ul>
          </nav>
          <section aria-labelledby="footer-contact-info">
            <h3 id="footer-contact-info">{t('contactHeading')}</h3>
            <ul className={styles.contactList} role="list">
              <li><MapPin size={16} aria-hidden="true" />{t('location')}</li>
              {email && <li><Mail size={16} aria-hidden="true" /><a href={`mailto:${email}`}>{email}</a></li>}
              {phone && <li><Phone size={16} aria-hidden="true" /><a href={`tel:${phone.replace(/[^\d+]/g, '')}`}>{phone}</a></li>}
              <li><Languages size={16} aria-hidden="true" />{t('languages')}</li>
            </ul>
          </section>
        </div>

        <div className={styles.bottom}>
          <p>© <CopyrightYear initialYear={new Date().getFullYear()} /> The Cozy Pack.</p>
          <ul className={styles.legal} role="list">
            <li><Link href={legalPaths.privacy}>{t('privacy')}</Link></li>
            <li><Link href={legalPaths.terms}>{t('terms')}</Link></li>
          </ul>
          <p className={styles.credit}>
            {portfolioUrl ? <a href={portfolioUrl}>{t('credit')}</a> : t('credit')}
          </p>
        </div>
      </div>
    </footer>
  );
}
