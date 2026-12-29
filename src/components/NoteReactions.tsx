'use client';

import { useEffect, useRef, useState } from 'react';

export const NOTE_REACTIONS = ['👍', '❤️', '😂', '🤔', '🔥'] as const;

interface NoteReactionsProps {
  /** nombre de la persona → emoji (una sola reacción por persona). */
  readonly reactions?: Record<string, string>;
  readonly currentUser: string;
  readonly onReact: (emoji: string) => void;
}

/** Tooltip con la lista de personas que eligieron un emoji. */
function WhoReacted({ emoji, names, currentUser }: Readonly<{ emoji: string; names: string[]; currentUser: string }>) {
  if (names.length === 0) return null;
  return (
    <div className="pointer-events-none absolute bottom-full left-0 z-40 mb-1 hidden min-w-max rounded-lg bg-gray-900 px-2.5 py-1.5 text-xs text-white shadow-xl group-hover/pill:block">
      <p className="mb-0.5 font-bold">{emoji} Reaccionaron:</p>
      <ul className="space-y-0.5">
        {names.map((name) => (
          <li key={name}>
            {name}
            {name === currentUser && ' (Tú)'}
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Reacciones sobre el borde inferior de la nota.
 * - En reposo: solo las reacciones dadas (emoji + recuento), ajustadas al ancho.
 * - Con el cursor sobre la nota: las 5 opciones para elegir.
 * - Al elegir una, el selector desaparece y se ve la reacción dada;
 *   vuelve a aparecer cuando el cursor sale y entra de nuevo en la nota.
 */
export default function NoteReactions({ reactions = {}, currentUser, onReact }: Readonly<NoteReactionsProps>) {
  const rootRef = useRef<HTMLDivElement>(null);
  // true justo después de elegir: oculta el selector hasta que el cursor salga de la nota
  const [picked, setPicked] = useState(false);

  useEffect(() => {
    const note = rootRef.current?.closest(String.raw`.group\/note`);
    if (!note) return;
    const reset = () => setPicked(false);
    note.addEventListener('mouseleave', reset);
    return () => note.removeEventListener('mouseleave', reset);
  }, []);

  // emoji → lista de personas que lo eligieron
  const byEmoji = new Map<string, string[]>();
  for (const [name, emoji] of Object.entries(reactions)) {
    byEmoji.set(emoji, [...(byEmoji.get(emoji) ?? []), name]);
  }
  const mine = reactions[currentUser];
  const given = NOTE_REACTIONS.filter((e) => byEmoji.has(e));

  const choose = (emoji: string) => {
    onReact(emoji);
    setPicked(true);
  };

  const pillState = (emoji: string) =>
    mine === emoji
      ? 'border-indigo-500 bg-indigo-100 text-indigo-700'
      : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50';

  // Reposo: se ocultan al pasar el cursor, salvo que acabemos de elegir
  const restingVisibility = picked ? '' : 'group-hover/note:hidden group-focus-within/note:hidden';
  // Selector: aparece al pasar el cursor, salvo que acabemos de elegir
  const pickerVisibility = picked ? 'hidden' : 'hidden group-hover/note:flex group-focus-within/note:flex';

  return (
    <div ref={rootRef} className="absolute -bottom-3 left-3 right-3 z-10">
      {/* Reacciones dadas: se autoajustan al ancho de la nota */}
      <div className={`flex min-w-0 flex-nowrap items-center gap-1 ${restingVisibility}`}>
        {given.map((emoji) => {
          const names = byEmoji.get(emoji) ?? [];
          return (
            <span
              key={emoji}
              className={`flex min-w-0 shrink items-center gap-0.5 overflow-hidden whitespace-nowrap rounded-full border text-xs font-semibold shadow-md ${
                given.length > 3 ? 'px-1.5' : 'px-2'
              } py-0.5 ${pillState(emoji)}`}
              aria-label={`${emoji} ${names.length}: ${names.join(', ')}`}
            >
              <span>{emoji}</span>
              <span>{names.length}</span>
            </span>
          );
        })}
      </div>

      {/* Opciones al pasar el cursor: tamaño medio, pueden sobresalir */}
      <div className={`w-max flex-nowrap items-center gap-1 ${pickerVisibility}`}>
        {NOTE_REACTIONS.map((emoji) => {
          const names = byEmoji.get(emoji) ?? [];
          return (
            <div key={emoji} className="group/pill relative shrink-0">
              <button
                type="button"
                onClick={() => choose(emoji)}
                title={mine === emoji ? 'Quitar mi reacción' : `Reaccionar con ${emoji}`}
                aria-label={`Reaccionar con ${emoji}`}
                aria-pressed={mine === emoji}
                className={`flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-sm font-semibold shadow-md transition-transform hover:scale-110 ${pillState(emoji)}`}
              >
                <span>{emoji}</span>
                {names.length > 0 && <span className="text-xs">{names.length}</span>}
              </button>
              <WhoReacted emoji={emoji} names={names} currentUser={currentUser} />
            </div>
          );
        })}
      </div>
    </div>
  );
}
