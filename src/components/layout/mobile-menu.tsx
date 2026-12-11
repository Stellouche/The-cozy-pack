'use client';

import {useRef, useState} from 'react';
import {Menu, X} from 'lucide-react';
import styles from './header.module.css';

type Props = {
  label: string;
  navigationLabel: string;
  links: {href: string; label: string}[];
};

export function MobileMenu({label, navigationLabel, links}: Props) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);

  return (
    <div className={styles.mobile} onKeyDown={(event) => {
      if (event.key === 'Escape' && open) {
        setOpen(false);
        trigger.current?.focus();
      }
    }}>
      <button
        type="button"
        ref={trigger}
        className={styles.toggle}
        aria-label={label}
        aria-expanded={open}
        aria-controls="mobile-nav"
        onClick={() => setOpen(!open)}
      >
        {open ? <X size={21} /> : <Menu size={21} />}
      </button>
      <nav id="mobile-nav" aria-label={navigationLabel} className={styles.mobilePanel} hidden={!open}>
        {links.map(({href, label}) => (
          <a key={href} href={href} onClick={() => setOpen(false)}>{label}</a>
        ))}
      </nav>
    </div>
  );
}
