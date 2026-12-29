'use client';

import { startCheckout } from '@/lib/auth';

/** Candado que reemplaza una función limitada en el plan Básico. */
export default function PremiumLock({ label, compact = false }: { label: string; compact?: boolean }) {
  return (
    <button
      type="button"
      onClick={() => startCheckout().catch((e) => window.alert((e as Error).message))}
      title="Disponible en Premium. Pulsa para ver el plan"
      className={`inline-flex items-center gap-1 rounded-lg border border-dashed border-amber-400 bg-amber-50 font-semibold text-amber-800 hover:bg-amber-100 ${
        compact ? 'px-2 py-1 text-xs' : 'px-3 py-2 text-sm'
      }`}
    >
      🔒 {label} <span className="font-normal">· Premium</span>
    </button>
  );
}
