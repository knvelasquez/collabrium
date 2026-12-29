'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useLiveCursorsContext } from '@/hooks/LiveCursorsProvider';
import { useUseLimit } from '@/hooks/useUseLimit';

const REACTIONS = [
  { emoji: '👏', label: 'Aplauso' },
  { emoji: '❤️', label: 'Me encanta' },
  { emoji: '😂', label: 'Gracioso' },
  { emoji: '🤔', label: 'Mmm…' },
  { emoji: '🔥', label: 'Excelente' },
] as const;

// Debe coincidir con la lista permitida en el servidor ("cursor:emoji")
const CURSOR_EMOJIS = ['😀', '😍', '😎', '🤯', '👀', '🎉', '👍', '🙏'] as const;

// Cada clic en la barra lanza una ráfaga de este tamaño
const BURST_COUNT = 6;
const BURST_GAP_MS = 120;

interface Floating {
  id: number;
  emoji: string;
  x: number;
  name?: string;
  color?: string;
}

let nextId = 0;

/** Barra fija de reacciones + emojis que suben flotando (propios y de otros). */
export default function Reactions() {
  const { sendReaction, sendCursorEmoji, connected } = useLiveCursorsContext();
  const [showCursorPicker, setShowCursorPicker] = useState(false);
  const [floating, setFloating] = useState<Floating[]>([]);
  // 3 usos y luego 60 s de espera: un solo límite para la barra y el emoji del cursor
  const { tryUse } = useUseLimit(3, 60_000);
  const [waitSecs, setWaitSecs] = useState<number | null>(null);
  const waitTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const allow = () => {
    const wait = tryUse();
    if (wait === 0) return true;
    setWaitSecs(wait);
    if (waitTimer.current) clearTimeout(waitTimer.current);
    waitTimer.current = setTimeout(() => setWaitSecs(null), 2500);
    return false;
  };

  const spawn = useCallback((item: Omit<Floating, 'id'>) => {
    const id = nextId++;
    setFloating((prev) => [...prev, { ...item, id }]);
    setTimeout(() => setFloating((prev) => prev.filter((f) => f.id !== id)), 2600);
  }, []);

  // Reacciones de los demás
  useEffect(() => {
    const onRemote = (e: Event) => {
      const d = (e as CustomEvent<Omit<Floating, 'id'>>).detail;
      if (d?.emoji) spawn(d);
    };
    window.addEventListener('remote-reaction', onRemote);
    return () => window.removeEventListener('remote-reaction', onRemote);
  }, [spawn]);

  const react = (emoji: string) => {
    if (!allow()) return;
    // Un clic = una ráfaga de varios emojis, escalonados y en posiciones distintas
    for (let i = 0; i < BURST_COUNT; i++) {
      setTimeout(() => {
        const x = 0.15 + Math.random() * 0.7;
        spawn({ emoji, x });
        sendReaction(emoji, x);
      }, i * BURST_GAP_MS);
    }
  };

  return (
    <>
      {/* Emojis flotantes */}
      <div className="pointer-events-none fixed inset-0 z-[90] overflow-hidden" aria-hidden="true">
        {floating.map((f) => (
          <div
            key={f.id}
            className="reaction-float absolute bottom-20 flex flex-col items-center"
            style={{ left: `${f.x * 100}%` }}
          >
            <span className="text-4xl drop-shadow-lg">{f.emoji}</span>
            {f.name && (
              <span
                className="mt-1 rounded-full px-2 py-0.5 text-[10px] font-semibold text-white shadow"
                style={{ backgroundColor: f.color ?? '#6366f1' }}
              >
                {f.name}
              </span>
            )}
          </div>
        ))}
      </div>

      {/* Barra visible siempre */}
      <div className="fixed bottom-4 left-1/2 z-[95] -translate-x-1/2">
        {waitSecs !== null && (
          <div
            role="alert"
            className="absolute bottom-full left-1/2 mb-3 -translate-x-1/2 whitespace-nowrap rounded-lg bg-gray-900 px-3 py-1.5 text-xs font-semibold text-white shadow-xl"
          >
            ⏱️ Debes esperar {waitSecs} s para volver a reaccionar
          </div>
        )}
        <div className="flex items-center gap-1 rounded-full border border-gray-200 bg-white/95 px-3 py-1.5 shadow-xl backdrop-blur dark:border-gray-600 dark:bg-gray-800/95">
          {REACTIONS.map((r) => (
            <div key={r.emoji} className="group relative">
              <button
                type="button"
                disabled={!connected}
                onClick={() => react(r.emoji)}
                aria-label={`Reaccionar: ${r.label}`}
                className="rounded-full p-1.5 text-2xl transition-transform hover:scale-125 active:scale-90 disabled:opacity-40"
              >
                {r.emoji}
              </button>
              <span className="pointer-events-none absolute bottom-full left-1/2 mb-2 -translate-x-1/2 whitespace-nowrap rounded-md bg-gray-900 px-2 py-1 text-xs font-medium text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100">
                {r.emoji} {r.label} · todos lo verán
              </span>
            </div>
          ))}

          {/* Emoji junto a mi cursor durante 2 s */}
          <span className="mx-1 h-6 w-px bg-gray-300 dark:bg-gray-600" aria-hidden="true" />
          <div className="group relative">
            <button
              type="button"
              disabled={!connected}
              onClick={() => setShowCursorPicker((v) => !v)}
              aria-label="Poner un emoji junto a mi cursor"
              aria-expanded={showCursorPicker}
              className="rounded-full p-1.5 text-2xl transition-transform hover:scale-125 active:scale-90 disabled:opacity-40"
            >
              🖱️
            </button>
            {showCursorPicker ? (
              <div className="absolute bottom-full left-1/2 mb-2 flex -translate-x-1/2 gap-1 rounded-full border border-gray-200 bg-white px-2 py-1 shadow-xl dark:border-gray-600 dark:bg-gray-800">
                {CURSOR_EMOJIS.map((e) => (
                  <button
                    key={e}
                    type="button"
                    onClick={() => {
                      if (!allow()) return;
                      sendCursorEmoji(e);
                      setShowCursorPicker(false);
                    }}
                    className="rounded-full p-1 text-2xl transition-transform hover:scale-125 active:scale-90"
                  >
                    {e}
                  </button>
                ))}
              </div>
            ) : (
              <span className="pointer-events-none absolute bottom-full left-1/2 mb-2 -translate-x-1/2 whitespace-nowrap rounded-md bg-gray-900 px-2 py-1 text-xs font-medium text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100">
                Emoji junto a tu cursor (2 s)
              </span>
            )}
          </div>
        </div>
      </div>

      <style>{`
        @keyframes reaction-rise {
          0% { transform: translateY(0) scale(0.6); opacity: 0; }
          15% { opacity: 1; transform: translateY(-40px) scale(1.1); }
          100% { transform: translateY(-60vh) scale(1); opacity: 0; }
        }
        .reaction-float { animation: reaction-rise 2.5s ease-out forwards; }
      `}</style>
    </>
  );
}
