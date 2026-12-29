'use client';

import {
  FONTS,
  MOODS,
  PATTERNS,
  SHAPES,
  STICKERS,
  type NoteStyle,
} from '@/utils/noteStyle';

interface NoteStylePickerProps {
  readonly style: NoteStyle;
  readonly onChange: (next: NoteStyle) => void;
}

const chip = (active: boolean) =>
  `rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors ${
    active
      ? 'border-indigo-500 bg-indigo-100 text-indigo-800 dark:bg-indigo-900/50 dark:text-indigo-100'
      : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100'
  }`;

const emojiBtn = (active: boolean) =>
  `flex h-9 w-9 items-center justify-center rounded-full border text-xl transition-transform hover:scale-110 ${
    active ? 'border-indigo-500 bg-indigo-100 dark:bg-indigo-900/50' : 'border-gray-300 bg-white dark:border-gray-600 dark:bg-gray-700'
  }`;

function Section({ title, children }: Readonly<{ title: string; children: React.ReactNode }>) {
  return (
    <div>
      <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-gray-500 dark:text-gray-400">{title}</p>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </div>
  );
}

/** Panel para personalizar la nota que se está escribiendo (ánimo, firma, forma, letra, textura, color). */
export default function NoteStylePicker({ style, onChange }: NoteStylePickerProps) {
  const set = (patch: Partial<NoteStyle>) => onChange({ ...style, ...patch });
  const toggleEmoji = (key: 'mood' | 'sticker', value: string) =>
    set({ [key]: style[key] === value ? undefined : value });

  return (
    <div
      role="group"
      aria-label="Personalizar nota"
      className="space-y-3 rounded-xl border border-blue-200 bg-white p-4 shadow-xl dark:border-blue-900 dark:bg-gray-800"
    >
      <Section title="Ánimo (se ve junto a tu firma)">
        {MOODS.map((m) => (
          <button
            key={m.emoji}
            type="button"
            title={m.label}
            aria-label={`Ánimo: ${m.label}`}
            aria-pressed={style.mood === m.emoji}
            onClick={() => toggleEmoji('mood', m.emoji)}
            className={emojiBtn(style.mood === m.emoji)}
          >
            {m.emoji}
          </button>
        ))}
      </Section>

      <Section title="Firma">
        <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-800 dark:text-gray-100">
          <input
            type="checkbox"
            checked={Boolean(style.anonymous)}
            onChange={(e) => set({ anonymous: e.target.checked || undefined })}
            className="h-4 w-4"
          />
          🕵️ Anónima: no mostrar mi nombre en la nota
        </label>
      </Section>

      <Section title="Pegatina">
        {STICKERS.map((s) => (
          <button
            key={s.emoji}
            type="button"
            title={s.label}
            aria-label={`Pegatina: ${s.label}`}
            aria-pressed={style.sticker === s.emoji}
            onClick={() => toggleEmoji('sticker', s.emoji)}
            className={emojiBtn(style.sticker === s.emoji)}
          >
            {s.emoji}
          </button>
        ))}
      </Section>

      <Section title="Forma">
        {SHAPES.map((o) => (
          <button
            key={o.id}
            type="button"
            aria-pressed={(style.shape ?? 'plain') === o.id}
            onClick={() => set({ shape: o.id === 'plain' ? undefined : o.id })}
            className={chip((style.shape ?? 'plain') === o.id)}
          >
            {o.label}
          </button>
        ))}
      </Section>

      <Section title="Letra">
        {FONTS.map((o) => (
          <button
            key={o.id}
            type="button"
            aria-pressed={(style.font ?? 'sans') === o.id}
            onClick={() => set({ font: o.id === 'sans' ? undefined : o.id })}
            className={chip((style.font ?? 'sans') === o.id)}
          >
            {o.label}
          </button>
        ))}
      </Section>

      <Section title="Textura">
        {PATTERNS.map((o) => (
          <button
            key={o.id}
            type="button"
            aria-pressed={(style.pattern ?? 'none') === o.id}
            onClick={() => set({ pattern: o.id === 'none' ? undefined : o.id })}
            className={chip((style.pattern ?? 'none') === o.id)}
          >
            {o.label}
          </button>
        ))}
      </Section>

      <Section title="Color libre">
        <label className="flex items-center gap-2 text-sm text-gray-800 dark:text-gray-100">
          <input
            type="color"
            value={style.customColor ?? '#fde68a'}
            onChange={(e) => set({ customColor: e.target.value })}
            aria-label="Elegir un color libre"
            className="h-8 w-12 cursor-pointer rounded border border-gray-300 bg-transparent"
          />
          {style.customColor ?? 'Sin color libre'}
        </label>
        {style.customColor && (
          <button type="button" onClick={() => set({ customColor: undefined })} className={chip(false)}>
            Quitar
          </button>
        )}
      </Section>

      <div className="flex justify-end border-t border-gray-200 pt-2 dark:border-gray-700">
        <button type="button" onClick={() => onChange({})} className={chip(false)}>
          ↺ Restablecer todo
        </button>
      </div>
    </div>
  );
}
