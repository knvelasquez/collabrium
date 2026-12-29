'use client';

import type { ReactNode } from 'react';
import { useFeatures } from '@/hooks/useFeatures';
import PremiumLock from '@/components/PremiumLock';

/**
 * Muestra su contenido solo si la sala tiene todas las funciones (Premium o trial).
 * En el plan Básico muestra un candado con `label`, o nada si `hide` es true.
 * El servidor ya bloquea estas funciones; esto solo evita mostrar botones que no funcionarían.
 */
export default function FeatureGate({
  label,
  compact,
  hide,
  children,
}: Readonly<{
  label: string;
  compact?: boolean;
  hide?: boolean;
  children: ReactNode;
}>) {
  const { full } = useFeatures();
  if (full) return <>{children}</>;
  return hide ? null : <PremiumLock label={label} compact={compact} />;
}
