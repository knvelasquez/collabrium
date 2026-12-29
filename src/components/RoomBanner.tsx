'use client';

import { useEffect, useState } from 'react';
import { useLiveCursorsContext } from '@/hooks/LiveCursorsProvider';
import { startCheckout } from '@/lib/auth';

function formatLeft(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (d > 0) return `${d} d ${h} h`;
  if (h > 0) return `${h} h ${m} min`;
  return `${m}:${String(s % 60).padStart(2, '0')}`;
}

/** Barra de la sala Pro: nombre, código para invitar, participantes y tiempo restante. */
export default function RoomBanner() {
  const { roomInfo } = useLiveCursorsContext();
  const [now, setNow] = useState(() => Date.now());
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  if (!roomInfo) return null;
  const left = roomInfo.endsAt - now;
  const urgent = left < 5 * 60_000;
  const trialLeft = roomInfo.fullFeatures && roomInfo.trialEndsAt ? roomInfo.trialEndsAt - now : null;
  const full = roomInfo.connected >= roomInfo.maxParticipants;

  const copy = async () => {
    const url = `${window.location.origin}/room/${roomInfo.code}`;
    if (roomInfo.isDemo && typeof navigator.share === 'function') {
      await navigator.share({ title: roomInfo.name, text: 'Únete a mi demo de Collabrium', url }).catch(() => null);
      return;
    }
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="border-b border-indigo-200 bg-indigo-50 px-6 py-2 text-sm text-indigo-900 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100">
      <div className="mx-auto flex flex-wrap items-center justify-center gap-x-6 gap-y-1">
        <span className="font-bold">{roomInfo.isDemo ? '🎯' : '🔒'} {roomInfo.name}</span>
        <button
          type="button"
          onClick={copy}
          title="Copiar el enlace para invitar"
          className="rounded-md bg-white px-2 py-0.5 font-mono text-xs font-bold tracking-widest shadow-sm hover:bg-indigo-100 dark:bg-gray-700 dark:hover:bg-gray-600"
        >
          {roomInfo.isDemo ? 'Invitar' : roomInfo.code} {copied ? '✅ Copiado' : '📋'}
        </button>
        <span className={full ? 'font-semibold text-amber-600' : ''}>
          👥 {roomInfo.connected}/{roomInfo.maxParticipants}
        </span>
        <span className={urgent ? 'font-bold text-red-600' : ''}>⏳ Expira en {formatLeft(left)}</span>
        {trialLeft !== null && trialLeft > 0 && (
          <span className="font-semibold text-emerald-600">✨ Funciones completas: quedan {formatLeft(trialLeft)}</span>
        )}
        {!roomInfo.fullFeatures && !roomInfo.isDemo && (
          <>
            <span className="text-gray-500">Modo Básico</span>
            <button
              type="button"
              onClick={() => startCheckout().catch(() => null)}
              className="rounded-md bg-indigo-600 px-2 py-0.5 text-xs font-bold text-white hover:bg-indigo-700"
            >
              Pasar a Premium
            </button>
          </>
        )}
      </div>
    </div>
  );
}
