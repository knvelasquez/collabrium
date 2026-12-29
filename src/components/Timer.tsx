'use client';

import { useEffect, useRef, useState } from 'react';
import { useLiveCursorsContext } from '@/hooks/LiveCursorsProvider';

const OPTIONS = [5, 10, 15] as const;
const optionLabel = (m: number) => (m < 1 ? `${m * 60} s` : `${m} min`);
// Tras llegar a 0 se muestra "¡Tiempo!" unos segundos
const DONE_VISIBLE_MS = 8000;
// Aviso cuando falta este tiempo
const WARN_MS = 60_000;

const format = (ms: number) => {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

/** Pitido corto con Web Audio (sin archivos). Puede fallar si el navegador aún no permite audio. */
function beep(times: number) {
  try {
    const Ctx = window.AudioContext;
    const ctx = new Ctx();
    for (let i = 0; i < times; i++) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = 880;
      gain.gain.value = 0.15;
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.3);
      osc.stop(ctx.currentTime + i * 0.3 + 0.18);
    }
    setTimeout(() => ctx.close(), times * 300 + 400);
  } catch {
    // Sin audio disponible: el aviso visual basta
  }
}

/**
 * Timer compartido en la barra superior. Cualquiera puede crearlo (5, 10 o 15 min);
 * una vez creado, solo quien lo creó puede sumar/restar 5 min o detenerlo. Avisa cuando falta 1 minuto y al terminar.
 */
export default function Timer() {
  const { sharedTimer, startTimer, adjustTimer, stopTimer, me, connected } = useLiveCursorsContext();
  const [now, setNow] = useState(() => Date.now());
  const [notice, setNotice] = useState<{ text: string; tone: 'warn' | 'done' } | null>(null);
  const warnedRef = useRef(false);
  const doneRef = useRef(false);
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const endsAt = sharedTimer?.endsAt ?? 0;
  useEffect(() => {
    if (!endsAt) return;
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, [endsAt]);

  const remaining = endsAt - now;
  const active = Boolean(sharedTimer) && remaining > -DONE_VISIBLE_MS;
  const finished = active && remaining <= 0;
  const warning = active && !finished && remaining <= WARN_MS;
  const isOwner = Boolean(sharedTimer) && sharedTimer?.by === me?.name;

  // Avisos: una sola vez por cada tramo (si suman tiempo, vuelven a activarse)
  useEffect(() => {
    if (!sharedTimer) {
      warnedRef.current = false;
      doneRef.current = false;
      return;
    }
    const show = (text: string, tone: 'warn' | 'done', ms: number) => {
      setNotice({ text, tone });
      if (noticeTimer.current) clearTimeout(noticeTimer.current);
      noticeTimer.current = setTimeout(() => setNotice(null), ms);
    };
    if (remaining > WARN_MS) {
      warnedRef.current = false;
      doneRef.current = false;
    } else if (remaining > 0 && !warnedRef.current) {
      warnedRef.current = true;
      show('⏳ ¡Queda 1 minuto!', 'warn', 5000);
      beep(1);
    } else if (remaining <= 0 && !doneRef.current) {
      doneRef.current = true;
      show('⏰ ¡Se acabó el tiempo!', 'done', 7000);
      beep(3);
    }
  }, [remaining, sharedTimer]);

  const box = 'flex items-center gap-3 rounded-lg bg-white/10 px-4 py-2 backdrop-blur-sm';
  const btn =
    'rounded-md bg-white/20 px-2.5 py-1 text-sm font-semibold text-white transition-colors hover:bg-white/30 disabled:opacity-40';

  const toast = notice && (
    <div
      role="alert"
      className={`fixed left-1/2 top-4 z-[10002] -translate-x-1/2 rounded-xl px-5 py-3 text-base font-bold text-white shadow-2xl ${
        notice.tone === 'done' ? 'bg-red-600' : 'bg-amber-500'
      }`}
    >
      {notice.text}
    </div>
  );

  if (!active || !sharedTimer) {
    return (
      <>
        {toast}
        <div className={box}>
          <span className="text-2xl">⏱️</span>
          <span className="hidden text-sm font-semibold text-white/90 lg:inline">Timer</span>
          {OPTIONS.map((m) => (
            <button
              key={m}
              type="button"
              disabled={!connected}
              onClick={() => startTimer(m)}
              className={btn}
              title={`Iniciar un timer de ${optionLabel(m)} para todos`}
            >
              {optionLabel(m)}
            </button>
          ))}
        </div>
      </>
    );
  }

  let tone = '';
  if (finished) tone = 'animate-pulse bg-red-500/40';
  else if (warning) tone = 'animate-pulse bg-amber-500/40';

  return (
    <>
      {toast}
      <div className={`relative ${box} ${tone}`}>
        <span className="text-2xl">{finished ? '⏰' : '⏱️'}</span>
        <div className="leading-tight">
          <div className="font-mono text-2xl font-bold text-white">
            {finished ? '¡Tiempo!' : format(remaining)}
          </div>
          <div className="text-[11px] text-white/80">
            {isOwner ? 'Lo creaste tú' : `Creado por ${sharedTimer.by}`}
          </div>
        </div>
        {isOwner && (
          <div className="flex gap-1">
            <button type="button" onClick={() => adjustTimer(-5)} className={btn} title="Quitar 5 minutos">
              −5
            </button>
            <button type="button" onClick={() => adjustTimer(5)} className={btn} title="Agregar 5 minutos (máx. 15 restantes)">
              +5
            </button>
            <button type="button" onClick={stopTimer} className={btn} title="Detener el timer para todos" aria-label="Detener timer">
              ✕
            </button>
          </div>
        )}

      </div>
    </>
  );
}
