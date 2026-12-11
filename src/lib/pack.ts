export type PackMedia =
  | {kind: 'image'; src: string}
  | {kind: 'video'; src: string; poster: string};

export const packMediaSizes = '(min-width: 760px) 328px, (min-width: 360px) 46vw, 270px';

type Dog = {
  slug: string;
  name: string;
  breed: 'yuumiBreed' | 'yoshiBreed';
  description: 'yuumi' | 'yoshi';
  media?: PackMedia;
  profilePath?: `/${string}`;
};

export const pack: readonly Dog[] = [
  {
    slug: 'yuumi',
    name: 'Yuumi',
    breed: 'yuumiBreed',
    description: 'yuumi',
    media: {kind: 'video', src: '/videos/yuumi-sdr.mp4', poster: '/images/yuumi/poster-sdr.webp'},
  },
  {
    slug: 'yoshi',
    name: 'Yoshi',
    breed: 'yoshiBreed',
    description: 'yoshi',
    media: {kind: 'video', src: '/videos/yoshi-sdr.mp4', poster: '/images/yoshi/poster-sdr.webp'},
  },
];
