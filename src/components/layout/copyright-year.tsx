'use client';

import {useSyncExternalStore} from 'react';

const subscribe = () => () => {};

export function CopyrightYear({initialYear}: {initialYear: number}) {
  return useSyncExternalStore(subscribe, () => new Date().getFullYear(), () => initialYear);
}
