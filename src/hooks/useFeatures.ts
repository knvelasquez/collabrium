'use client';

import { useContext } from 'react';
import { LiveCursorsContext } from '@/hooks/LiveCursorsProvider';

/** Funciones completas de la sala. Sin sala con código no se limita nada. El servidor decide; esto solo oculta botones. */
export function useFeatures() {
  const info = useContext(LiveCursorsContext)?.roomInfo ?? null;
  return { full: info ? info.fullFeatures : true, trialEndsAt: info?.trialEndsAt ?? null };
}
