import {Minus, Plus} from 'lucide-react';
import {useTranslations} from 'next-intl';
import styles from './home.module.css';

const faqGroups = [
  {id: 'stay', questions: ['where', 'kennel', 'alone', 'routine']},
  {id: 'wellbeing', questions: ['dogs', 'breeds', 'anxious', 'vaccinations', 'emergency']},
  {id: 'bookings', questions: ['meet', 'bring', 'updates', 'confirmation']},
] as const;

export function Faq() {
  const t = useTranslations('home.faqContent');

  return (
    <section id="faq" className={`${styles.referenceSection} ${styles.faq}`} aria-labelledby="faq-title">
      <div className={`wrap ${styles.referenceWrap}`}>
        <p className={styles.sectionEyebrow}>{t('eyebrow')}</p>
        <h2 id="faq-title">{t('title')}</h2>
        <p className={styles.faqIntro}>{t('intro')}</p>
        <div className={styles.questions}>
          {faqGroups.map(({id, questions}) => (
            <section key={id} aria-labelledby={`faq-${id}`}>
              <h3 id={`faq-${id}`}>{t(`categories.${id}`)}</h3>
              {questions.map((question) => (
                <details key={question}>
                  <summary>
                    <span>{t(`questions.${question}.question`)}</span>
                    <Plus className={styles.faqPlus} size={16} aria-hidden="true" />
                    <Minus className={styles.faqMinus} size={16} aria-hidden="true" />
                  </summary>
                  <p>{t(`questions.${question}.answer`)}</p>
                </details>
              ))}
            </section>
          ))}
        </div>
        <p className={styles.faqContact}>
          {t.rich('contact', {link: (text) => <a href="#contact">{text}</a>})}
        </p>
      </div>
    </section>
  );
}
