import Image from 'next/image';
import {PawPrint} from 'lucide-react';
import {useTranslations} from 'next-intl';
import {Link} from '@/i18n/navigation';
import {pack, packMediaSizes} from '@/lib/pack';
import {PackPlayback, PackVideo} from './pack-video';
import styles from './home.module.css';

const differences = [
  ['proofHome', 'proofHomeText'],
  ['proofSmall', 'proofSmallText'],
  ['proofNews', 'proofNewsText'],
] as const;

const commitments = ['aboutRoutines', 'aboutGarden', 'aboutSeparate', 'aboutLanguages'] as const;

export function Differences() {
  const t = useTranslations('home');

  return (
    <div className={styles.proof}>
      <ul className={`wrap ${styles.referenceWrap} ${styles.proofGrid}`} role="list">
        {differences.map(([name, text]) => (
          <li key={name}><strong>{t(name)}</strong><small>{t(text)}</small></li>
        ))}
      </ul>
    </div>
  );
}

export function Meet() {
  const t = useTranslations('home');

  return (
    <>
      <section id="about" className={`${styles.referenceSection} ${styles.about}`} aria-labelledby="about-title">
        <div className={`wrap ${styles.referenceWrap} ${styles.aboutGrid}`}>
          <div className={styles.aboutPhoto}>
            <Image src="/images/photo-no-bg.png" alt={t('aboutPhotoAlt')} fill sizes="(min-width: 1180px) 440px, (min-width: 701px) 44vw, 90vw" />
          </div>
          <div>
            <p className={styles.sectionEyebrow}>{t('aboutEyebrow')}</p>
            <h2 id="about-title">{t('aboutTitle')}</h2>
            <p className={styles.aboutCopy}>{t('aboutText')}</p>
            <ul className={styles.checklist} role="list">
              {commitments.map((key) => (
                <li key={key}><span aria-hidden="true">✓</span>{t(key)}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>
      <section className={`${styles.referenceSection} ${styles.packSection}`} aria-labelledby="pack-title">
        <div className={`wrap ${styles.referenceWrap} ${styles.packWrap}`}>
          <PackPlayback
            playLabel={t('packPlay')}
            pauseLabel={t('packPause')}
            intro={
              <div>
                <p className={styles.sectionEyebrow}>{t('packEyebrow')}</p>
                <h2 id="pack-title">{t('packTitle')}</h2>
                <p className={styles.packIntro}>{t('packText')}</p>
              </div>
            }
          >
            <div id="pack-profiles" className={styles.pack}>
              {pack.map(({slug, name, breed, description, media, profilePath}) => (
                <article key={slug} id={slug}>
                  {media?.kind === 'video' ? (
                    <PackVideo media={media} label={t('packMediaLabel', {name})} />
                  ) : (
                    <div className={styles.packMedia}>
                      {media ? (
                        <Image src={media.src} alt={t('packMediaLabel', {name})} fill sizes={packMediaSizes} />
                      ) : (
                        <>
                          <PawPrint size={26} aria-hidden="true" />
                          <p>{t('packMediaPending')}</p>
                        </>
                      )}
                    </div>
                  )}
                  <div className={styles.packBio}>
                    <h3>{name}</h3>
                    <p className={styles.packBreed}>{t(breed)}</p>
                    <p className={styles.packDescription}>{t(description)}</p>
                    {profilePath && <Link className={styles.packProfile} href={profilePath}>{t('packProfile', {name})}</Link>}
                  </div>
                </article>
              ))}
            </div>
          </PackPlayback>
        </div>
      </section>
    </>
  );
}
