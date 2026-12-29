'use client';

import { useEffect, useRef, useState } from 'react';
import { useLiveCursorsContext } from '@/hooks/LiveCursorsProvider';

interface PanelNote {
  id: string;
  text: string;
  isPublished?: boolean;
  reactions?: Record<string, string>;
}

interface FeedItem {
  id: number;
  icon: string;
  name: string;
  detail: string;
  color?: string;
}

// Siempre se muestran (como máximo) las últimas 10; el tamaño del panel no cambia
const MAX_ITEMS = 10;
let nextId = 0;

/** Panel "En vivo" de tamaño fijo: quién escribe y las últimas 10 reacciones/señales. */
export default function LiveActivityPanel({ notes = [] }: { readonly notes?: PanelNote[] }) {
  const { cursors, me } = useLiveCursorsContext();
  const [feed, setFeed] = useState<FeedItem[]>([]);
  const prevReactions = useRef<Map<string, string> | null>(null);
  // Nombre propio en un ref: así tus acciones nunca se muestran en tu panel
  const myName = useRef<string | undefined>(undefined);
  myName.current = me?.name;
  // La barra manda ráfagas de 6 emojis: se anota solo la primera de cada ráfaga
  const lastBar = useRef<Record<string, number>>({});

  // Reacciones a notas: se detectan comparando el estado anterior con el actual
  useEffect(() => {
    const current = new Map<string, string>();
    const fresh: FeedItem[] = [];
    for (const n of notes) {
      for (const [name, emoji] of Object.entries(n.reactions ?? {})) {
        const key = `${n.id}|${name}`;
        current.set(key, emoji);
        if (name === myName.current) continue;
        if (prevReactions.current && prevReactions.current.get(key) !== emoji) {
          const preview = n.isPublished ? `“${n.text.slice(0, 32)}”` : 'una nota oculta';
          fresh.unshift({ id: nextId++, icon: emoji, name, detail: `en ${preview}` });
        }
      }
    }
    prevReactions.current = current;
    if (fresh.length > 0) setFeed((prev) => [...fresh, ...prev].slice(0, MAX_ITEMS));
  }, [notes]);

  // Reacciones sueltas (barra) y pings de los demás
  useEffect(() => {
    const push = (item: FeedItem) => setFeed((prev) => [item, ...prev].slice(0, MAX_ITEMS));
    const onReaction = (e: Event) => {
      const d = (e as CustomEvent<{ emoji?: string; name?: string; color?: string }>).detail;
      if (d?.emoji) {
        const who = d.name ?? 'Alguien';
        const now = Date.now();
        if (now - (lastBar.current[who] ?? 0) < 3000) return;
        lastBar.current[who] = now;
        push({ id: nextId++, icon: d.emoji, name: who, detail: 'usó una reacción de la barra', color: d.color });
      }
    };
    const onPing = (e: Event) => {
      const d = (e as CustomEvent<{ name?: string; color?: string }>).detail;
      push({ id: nextId++, icon: '📍', name: d?.name ?? 'Alguien', detail: 'señaló un punto', color: d?.color });
    };
    const onConfetti = (e: Event) => {
      const d = (e as CustomEvent<{ name?: string; color?: string }>).detail;
      push({ id: nextId++, icon: '🎉', name: d?.name ?? 'Alguien', detail: 'tiró confeti', color: d?.color });
    };
    const onCursorEmoji = (e: Event) => {
      const d = (e as CustomEvent<{ emoji?: string; name?: string; color?: string }>).detail;
      push({
        id: nextId++,
        icon: d?.emoji ?? '😀',
        name: d?.name ?? 'Alguien',
        detail: 'usó un emoji de cursor',
        color: d?.color,
      });
    };
    window.addEventListener('remote-reaction', onReaction);
    window.addEventListener('remote-ping', onPing);
    window.addEventListener('remote-confetti', onConfetti);
    window.addEventListener('remote-cursor-emoji', onCursorEmoji);
    return () => {
      window.removeEventListener('remote-reaction', onReaction);
      window.removeEventListener('remote-ping', onPing);
      window.removeEventListener('remote-confetti', onConfetti);
      window.removeEventListener('remote-cursor-emoji', onCursorEmoji);
    };
  }, []);

  // Cuando alguien empieza a escribir / mover una nota, queda registrado en la lista
  const prevActivity = useRef<Record<string, string>>({});
  useEffect(() => {
    const fresh: FeedItem[] = [];
    const next: Record<string, string> = {};
    for (const c of Object.values(cursors)) {
      const act = c.activity ?? 'idle';
      next[c.id] = act;
      const before = prevActivity.current[c.id] ?? 'idle';
      if (c.id !== me?.id && act !== 'idle' && before !== act) {
        fresh.unshift({
          id: nextId++,
          icon: act === 'dragging' ? '✋' : '✍️',
          name: c.name,
          detail: act === 'dragging' ? 'empezó a mover una nota' : 'empezó a escribir',
          color: c.color,
        });
      }
    }
    prevActivity.current = next;
    if (fresh.length > 0) setFeed((prev) => [...fresh, ...prev].slice(0, MAX_ITEMS));
  }, [cursors, me?.id]);

  const items = feed;

  return (
    <aside
      aria-label="Actividad en vivo"
      className="flex h-80 w-full flex-col overflow-hidden rounded-xl border border-blue-200 bg-white/70 p-4 shadow-sm dark:border-blue-900 dark:bg-gray-800/70"
    >
      <h3 className="mb-3 flex shrink-0 items-center gap-2 text-sm font-bold text-gray-800 dark:text-white">
        <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-green-500" aria-hidden="true" />
        <span>En vivo · últimas {MAX_ITEMS}</span>
      </h3>

      <ul className="min-h-0 flex-1 space-y-1.5 overflow-hidden">
        {items.length === 0 && (
          <li className="text-xs text-gray-500 dark:text-gray-400">
            Aquí verás quién escribe, las reacciones a las notas y las señales de los demás.
          </li>
        )}
        {items.map((f, i) => (
          <li key={`${f.id}-${i}`} className="flex items-center gap-2 truncate text-xs text-gray-800 dark:text-gray-100">
            <span className="w-5 shrink-0 text-center text-base leading-none">{f.icon}</span>
            <span className="truncate">
              <b style={f.color ? { color: f.color } : undefined}>{f.name}</b> {f.detail}
            </span>
          </li>
        ))}
      </ul>
    </aside>
  );
}
