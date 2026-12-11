'use client';

import Image from 'next/image';
import {Pause, Play} from 'lucide-react';
import {createContext, useContext, useEffect, useRef, useState, useSyncExternalStore, type ReactNode} from 'react';
import type {PackMedia} from '@/lib/pack';
import styles from './home.module.css';

const motionPreference = '(prefers-reduced-motion: reduce)';
const PlaybackContext = createContext(false);

function subscribeToMotionPreference(onChange: () => void) {
  const query = window.matchMedia(motionPreference);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

function prefersReducedMotion() {
  return window.matchMedia(motionPreference).matches;
}

export function PackPlayback({intro, children, playLabel, pauseLabel}: {
  intro: ReactNode;
  children: ReactNode;
  playLabel: string;
  pauseLabel: string;
}) {
  const reduceMotion = useSyncExternalStore(subscribeToMotionPreference, prefersReducedMotion, () => true);
  const [choice, setChoice] = useState<{reduceMotion: boolean; playing: boolean}>();
  const playing = choice?.reduceMotion === reduceMotion ? choice.playing : !reduceMotion;

  return (
    <PlaybackContext.Provider value={playing}>
      <div className={styles.packHeader}>
        {intro}
        <button
          type="button"
          className={styles.packPlayback}
          aria-label={playing ? pauseLabel : playLabel}
          aria-controls="pack-profiles"
          onClick={() => setChoice({reduceMotion, playing: !playing})}
        >
          {playing ? <Pause size={18} aria-hidden="true" /> : <Play size={18} aria-hidden="true" />}
        </button>
      </div>
      {children}
    </PlaybackContext.Provider>
  );
}

export function PackVideo({media, label}: {
  media: Extract<PackMedia, {kind: 'video'}>;
  label: string;
}) {
  const container = useRef<HTMLDivElement>(null);
  const player = useRef<HTMLVideoElement>(null);
  const [hasEnteredViewport, setHasEnteredViewport] = useState(false);
  const [visible, setVisible] = useState(false);
  const [failed, setFailed] = useState(false);
  const playing = useContext(PlaybackContext);

  useEffect(() => {
    const element = container.current;
    if (!element) return;

    const observer = new IntersectionObserver(([entry]) => {
      setVisible(entry.isIntersecting);
      if (entry.isIntersecting) setHasEnteredViewport(true);
    });

    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const video = player.current;
    if (!video) return;
    if (playing && visible) void video.play().catch(() => {});
    else video.pause();
  }, [hasEnteredViewport, playing, visible]);

  return (
    <div ref={container} className={styles.packMedia}>
      {hasEnteredViewport && !failed ? (
        <video
          ref={player}
          src={media.src}
          poster={media.poster}
          aria-label={label}
          loop
          muted
          playsInline
          preload="none"
          onError={() => setFailed(true)}
        />
      ) : (
        <Image src={media.poster} alt={label} fill unoptimized />
      )}
    </div>
  );
}
