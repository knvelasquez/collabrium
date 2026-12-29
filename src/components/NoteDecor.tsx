'use client';

import { getNoteVisual, MOODS, sanitizeNoteStyle, type NoteStyle } from '@/utils/noteStyle';

interface NoteDecorProps {
  readonly style?: NoteStyle;
  /** En notas ocultas no se muestra la pegatina (podría delatar el contenido). */
  readonly showSticker?: boolean;
}

/** Adornos de una nota: cinta, esquina doblada y pegatina. Va dentro de un contenedor `relative`. */
export default function NoteDecor({ style, showSticker = true }: NoteDecorProps) {
  const s = sanitizeNoteStyle(style);
  if (!s) return null;
  return (
    <>
      {s.shape === 'tape' && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-2 left-1/2 h-5 w-16 -translate-x-1/2 -rotate-3 bg-white/60 shadow-sm"
        />
      )}
      {s.shape === 'folded' && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-0 h-6 w-6 rounded-tl-xl"
          style={{ background: 'linear-gradient(135deg, rgba(255,255,255,0.55) 50%, rgba(0,0,0,0.2) 50%)' }}
        />
      )}
      {showSticker && s.sticker && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -left-3 -top-4 z-10 -rotate-12 text-3xl drop-shadow"
        >
          {s.sticker}
        </span>
      )}
    </>
  );
}

interface NoteAuthorLineProps {
  readonly author: string;
  readonly style?: NoteStyle;
  /** Un nota oculta no muestra el ánimo (es parte de lo que se revela después). */
  readonly showMood?: boolean;
  readonly className?: string;
}

/** Línea del autor: ánimo + nombre, o "Anónimo" si la nota se firmó así. */
export function NoteAuthorLine({ author, style, showMood = true, className = 'text-xs' }: NoteAuthorLineProps) {
  const vis = getNoteVisual(style);
  const moodLabel = MOODS.find((m) => m.emoji === vis.mood)?.label;
  return (
    <span className={`${className} ${vis.onDark ? 'text-white/90' : 'text-gray-600'}`}>
      {showMood && vis.mood && (
        <span role="img" aria-label={`Ánimo: ${moodLabel}`} title={moodLabel} className="mr-1 text-sm">
          {vis.mood}
        </span>
      )}
      {vis.anonymous ? '🕵️ Anónimo' : `👤 ${author}`}
    </span>
  );
}
