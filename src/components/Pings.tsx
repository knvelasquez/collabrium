'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useLiveCursorsContext } from '@/hooks/LiveCursorsProvider';

interface PingItem {
  id: number;
  /** Posición en el documento (px) para que siga a la nota al hacer scroll. */
  left: number;
  top: number;
  name?: string;
  color: string;
}

const PING_MS = 2600;
const MAX_PINGS = 3;
const LOCK_MS = 60_000;
let nextId = 0;

/** Elementos donde un doble clic tiene otro significado (no se hace ping). */
const IGNORE = 'input, textarea, button, select, a, [contenteditable="true"]';

/** Doble clic en el tablero = círculo pulsante con tu color y nombre, visible para todos. */
export default function Pings() {
  const { me, sendPing, connected } = useLiveCursorsContext();
  const [pings, setPings] = useState<PingItem[]>([]);

  const spawn = useCallback((item: Omit<PingItem, 'id'>) => {
    const id = nextId++;
    setPings((prev) => [...prev, { ...item, id }]);
    setTimeout(() => {
      setPings((prev) => prev.filter((p) => p.id !== id));
      // Al desaparecer, el círculo "explota" en confeti (mismo efecto que el clic derecho)
      window.dispatchEvent(
        new CustomEvent('remote-confetti', {
          detail: {
            x: (item.left - window.scrollX) / window.innerWidth,
            y: (item.top - window.scrollY) / window.innerHeight,
          },
        })
      );
    }, PING_MS);
  }, []);

  // Límite propio: 3 pings y luego 60 s de espera
  const usedRef = useRef(0);
  const lockedUntilRef = useRef(0);
  const [waitTip, setWaitTip] = useState<{ left: number; top: number; secs: number } | null>(null);
  const tipTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Mis dobles clics
  useEffect(() => {
    const onDouble = (e: MouseEvent) => {
      if (!connected) return;
      if ((e.target as HTMLElement | null)?.closest(IGNORE)) return;
      const now = Date.now();
      if (lockedUntilRef.current > now) {
        // Sin pings disponibles: tooltip junto al cursor
        const secs = Math.ceil((lockedUntilRef.current - now) / 1000);
        setWaitTip({ left: e.pageX, top: e.pageY, secs });
        if (tipTimer.current) clearTimeout(tipTimer.current);
        tipTimer.current = setTimeout(() => setWaitTip(null), 2500);
        return;
      }
      if (lockedUntilRef.current) {
        // La espera terminó: se recuperan los 3 pings
        lockedUntilRef.current = 0;
        usedRef.current = 0;
      }
      usedRef.current += 1;
      if (usedRef.current >= MAX_PINGS) lockedUntilRef.current = now + LOCK_MS;
      // Posición relativa al documento, en porcentajes (consistente entre pantallas)
      const x = e.pageX / document.documentElement.scrollWidth;
      const y = e.pageY / document.documentElement.scrollHeight;
      spawn({
        left: e.pageX,
        top: e.pageY,
        name: me?.name,
        color: me?.color ?? '#6366f1',
      });
      sendPing(x, y);
    };
    window.addEventListener('dblclick', onDouble);
    return () => window.removeEventListener('dblclick', onDouble);
  }, [connected, me, sendPing, spawn]);

  // Pings de los demás
  useEffect(() => {
    const onRemote = (e: Event) => {
      const d = (e as CustomEvent<{ x: number; y: number; name?: string; color?: string }>).detail;
      if (typeof d?.x !== 'number' || typeof d?.y !== 'number') return;
      spawn({
        left: d.x * document.documentElement.scrollWidth,
        top: d.y * document.documentElement.scrollHeight,
        name: d.name,
        color: d.color ?? '#6366f1',
      });
    };
    window.addEventListener('remote-ping', onRemote);
    return () => window.removeEventListener('remote-ping', onRemote);
  }, [spawn]);

  return (
    <div className="pointer-events-none absolute inset-0 z-[85] overflow-hidden" aria-hidden="true">
      {pings.map((p) => (
        <div key={p.id} className="absolute" style={{ left: p.left, top: p.top }}>
          {/* Dos ondas que se expanden + punto central */}
          <span className="ping-ring" style={{ borderColor: p.color }} />
          <span className="ping-ring ping-ring-delay" style={{ borderColor: p.color }} />
          <span className="ping-dot" style={{ backgroundColor: p.color }} />
          {p.name && (
            <span
              className="ping-label absolute left-4 top-4 whitespace-nowrap rounded-full px-3 py-1 text-sm font-semibold text-white shadow-lg"
              style={{ backgroundColor: p.color }}
            >
              {p.name}
            </span>
          )}
        </div>
      ))}

      {waitTip && (
        <div
          role="alert"
          className="absolute whitespace-nowrap rounded-lg bg-gray-900 px-3 py-1.5 text-xs font-semibold text-white shadow-xl"
          style={{ left: waitTip.left + 16, top: waitTip.top + 12 }}
        >
          ⏱️ Debes esperar {waitTip.secs} s para volver a señalar
        </div>
      )}

      <style>{`
        .ping-ring, .ping-dot { position: absolute; border-radius: 9999px; transform: translate(-50%, -50%); }
        .ping-ring { width: 48px; height: 48px; border: 5px solid; opacity: 0; animation: ping-wave 1.3s ease-out 2; }
        .ping-ring-delay { animation-delay: 0.35s; }
        .ping-dot { width: 20px; height: 20px; box-shadow: 0 0 0 4px #fff; animation: ping-fade ${PING_MS}ms ease-out forwards; }
        .ping-label { animation: ping-fade ${PING_MS}ms ease-out forwards; }
        @keyframes ping-wave {
          0% { transform: translate(-50%, -50%) scale(0.4); opacity: 0.9; }
          100% { transform: translate(-50%, -50%) scale(4.5); opacity: 0; }
        }
        @keyframes ping-fade {
          0%, 70% { opacity: 1; }
          100% { opacity: 0; }
        }
      `}</style>
    </div>
  );
}
