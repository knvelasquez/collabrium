import type { CSSProperties } from 'react';

/** Personalización de una nota. Viaja dentro de la nota, así que todos la ven igual. */
export type NoteShape = 'plain' | 'folded' | 'tape' | 'tilt';
export type NoteFont = 'sans' | 'hand' | 'mono';
export type NotePattern = 'none' | 'lines' | 'dots' | 'grid';

export interface NoteStyle {
  /** Emoji de ánimo de quien escribe. */
  mood?: string;
  /** Pegatina decorativa en la esquina. */
  sticker?: string;
  /** Oculta el nombre del autor en la interfaz. */
  anonymous?: boolean;
  shape?: NoteShape;
  font?: NoteFont;
  pattern?: NotePattern;
  /** Color libre (#rrggbb); si existe, gana sobre el color fijo. */
  customColor?: string;
}

export const MOODS = [
  { emoji: '😄', label: 'Contento' },
  { emoji: '😊', label: 'Tranquilo' },
  { emoji: '😐', label: 'Neutral' },
  { emoji: '😕', label: 'Confundido' },
  { emoji: '😤', label: 'Frustrado' },
  { emoji: '😢', label: 'Triste' },
  { emoji: '🤩', label: 'Entusiasmado' },
  { emoji: '😴', label: 'Cansado' },
] as const;

export const STICKERS = [
  { emoji: '⭐', label: 'Destacado' },
  { emoji: '🔥', label: 'Urgente' },
  { emoji: '💡', label: 'Idea' },
  { emoji: '🐛', label: 'Problema' },
  { emoji: '⚠️', label: 'Riesgo' },
  { emoji: '🚀', label: 'Mejora' },
  { emoji: '❤️', label: 'Reconocimiento' },
  { emoji: '📌', label: 'Importante' },
] as const;

export const SHAPES: readonly { id: NoteShape; label: string }[] = [
  { id: 'plain', label: 'Lisa' },
  { id: 'folded', label: 'Esquina doblada' },
  { id: 'tape', label: 'Con cinta' },
  { id: 'tilt', label: 'Inclinada' },
];

export const FONTS: readonly { id: NoteFont; label: string }[] = [
  { id: 'sans', label: 'Normal' },
  { id: 'hand', label: 'Manuscrita' },
  { id: 'mono', label: 'Técnica' },
];

export const PATTERNS: readonly { id: NotePattern; label: string }[] = [
  { id: 'none', label: 'Lisa' },
  { id: 'lines', label: 'Rayas' },
  { id: 'dots', label: 'Puntos' },
  { id: 'grid', label: 'Cuadrícula' },
];

const HAND_FONT = '"Segoe Print", "Bradley Hand", "Comic Sans MS", "Marker Felt", cursive';

const PATTERN_CSS: Record<Exclude<NotePattern, 'none'>, CSSProperties> = {
  lines: {
    backgroundImage:
      'repeating-linear-gradient(to bottom, transparent 0, transparent 23px, rgba(0,0,0,0.09) 23px, rgba(0,0,0,0.09) 24px)',
  },
  dots: {
    backgroundImage: 'radial-gradient(rgba(0,0,0,0.14) 1.2px, transparent 1.4px)',
    backgroundSize: '14px 14px',
  },
  grid: {
    backgroundImage:
      'linear-gradient(rgba(0,0,0,0.07) 1px, transparent 1px), linear-gradient(90deg, rgba(0,0,0,0.07) 1px, transparent 1px)',
    backgroundSize: '18px 18px',
  },
};

const HEX = /^#[0-9a-f]{6}$/i;

/**
 * Deja solo valores permitidos. La nota puede venir de otro navegador (por el socket),
 * así que nada de lo que llegue se usa sin validar.
 */
export function sanitizeNoteStyle(raw: unknown): NoteStyle | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const r = raw as Record<string, unknown>;
  const out: NoteStyle = {};

  const mood = r.mood;
  if (MOODS.some((m) => m.emoji === mood)) out.mood = mood as string;
  const sticker = r.sticker;
  if (STICKERS.some((s) => s.emoji === sticker)) out.sticker = sticker as string;
  if (r.anonymous === true) out.anonymous = true;

  const shape = r.shape;
  if (shape !== 'plain' && SHAPES.some((o) => o.id === shape)) out.shape = shape as NoteShape;
  const font = r.font;
  if (font !== 'sans' && FONTS.some((o) => o.id === font)) out.font = font as NoteFont;
  const pattern = r.pattern;
  if (pattern !== 'none' && PATTERNS.some((o) => o.id === pattern)) out.pattern = pattern as NotePattern;

  const color = r.customColor;
  if (typeof color === 'string' && HEX.test(color)) out.customColor = color.toLowerCase();

  return Object.keys(out).length > 0 ? out : undefined;
}

/** Lee el estilo guardado en un arrastre (JSON en `dataTransfer`). */
export function parseNoteStyle(json: string): NoteStyle | undefined {
  if (!json) return undefined;
  try {
    return sanitizeNoteStyle(JSON.parse(json));
  } catch {
    return undefined;
  }
}

// Con un color libre oscuro el texto gris no se lee: se cambia a blanco
function isDark(hex: string) {
  const n = Number.parseInt(hex.slice(1), 16);
  const luminance = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return luminance < 0.55;
}

/** Todo lo que hace falta para dibujar una nota con su estilo. */
export function getNoteVisual(raw?: NoteStyle) {
  const s = sanitizeNoteStyle(raw);
  const css: CSSProperties = {};
  if (s?.customColor) css.backgroundColor = s.customColor;
  if (s?.font === 'hand') css.fontFamily = HAND_FONT;
  if (s?.pattern && s.pattern !== 'none') Object.assign(css, PATTERN_CSS[s.pattern]);

  // Clases completas (no armadas con piezas) para que Tailwind las detecte
  const classes: string[] = [];
  if (s?.font === 'mono') classes.push('font-mono');
  if (s?.shape === 'tilt') classes.push('rotate-[1.5deg]');

  const onDark = Boolean(s?.customColor && isDark(s.customColor));
  return {
    css,
    className: classes.join(' '),
    mood: s?.mood,
    sticker: s?.sticker,
    anonymous: Boolean(s?.anonymous),
    /** Color del texto principal de la nota. */
    textClass: onDark ? 'text-white' : 'text-gray-800',
    onDark,
  };
}
