import { getNoteVisual, type NoteStyle } from '@/utils/noteStyle';
import { WATERMARK, wrapText } from '@/utils/exportActionables';

type Ctx = CanvasRenderingContext2D;

interface BoardNote {
  id: string;
  text: string;
  color: string;
  author: string;
  columnId: string;
  isPublished?: boolean;
  order?: number;
  reactions?: Record<string, string>;
  style?: NoteStyle;
}

interface BoardGroup {
  id: string;
  title: string;
  notes: BoardNote[];
  columnId: string;
  order?: number;
}

const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const HAND_FONT = '"Segoe Print", "Bradley Hand", "Comic Sans MS", "Marker Felt", cursive';

const WIDTH = 2400;
const PER_ROW = 3; // notas por fila, como en el tablero
const NOTE_GAP = 12;
const PAD = 40;
const COL_GAP = 28;
const HEADER_H = 120;
const COL_HEAD_H = 64;
const CARD_GAP = 14;
const MAX_CANVAS_PX = 15000; // los navegadores limitan el tamaño del canvas

const COLUMNS = [
  { id: 'col-1', title: 'Lo que venimos haciendo bien', icon: '✅', color: '#86efac' },
  { id: 'col-2', title: 'Lo que no estuvo tan bien', icon: '⚠️', color: '#fca5a5' },
  { id: 'col-3', title: 'Lo que debemos mejorar', icon: '💡', color: '#93c5fd' },
] as const;

// Clases de Tailwind de las notas -> color real
const NOTE_COLORS: Record<string, string> = {
  'bg-yellow-200': '#fef08a',
  'bg-pink-200': '#fbcfe8',
  'bg-blue-200': '#bfdbfe',
  'bg-green-200': '#bbf7d0',
  'bg-purple-200': '#e9d5ff',
};

interface Block {
  height: number;
  /** Dibuja el bloque en el canvas real (`ctx`); la medición usa otro contexto aparte. */
  draw: (ctx: Ctx, x: number, y: number) => void;
}

function countReactions(reactions?: Record<string, string>): [string, number][] {
  const counts: Record<string, number> = {};
  for (const emoji of Object.values(reactions ?? {})) counts[emoji] = (counts[emoji] ?? 0) + 1;
  return Object.entries(counts);
}

/** Mide una nota y devuelve cómo dibujarla. */
function noteBlock(probe: Ctx, note: BoardNote, w: number): Block {
  const v = getNoteVisual(note.style);
  const published = note.isPublished !== false;
  const bg = v.css.backgroundColor ? String(v.css.backgroundColor) : (NOTE_COLORS[note.color] ?? '#fef08a');
  let family = FONT;
  if (v.className.includes('font-mono')) family = 'ui-monospace, Menlo, Consolas, monospace';
  else if (v.css.fontFamily) family = String(v.css.fontFamily);
  const pad = 14;
  const sticker = published ? v.sticker : undefined;
  const textW = w - pad * 2 - (sticker ? 26 : 0);

  probe.font = `15px ${family}`;
  let lines = published ? wrapText(probe, note.text, textW) : ['🔒 Nota oculta'];
  if (lines.length > 14) lines = [...lines.slice(0, 13), `${lines[13].slice(0, 40)}…`];

  const reactions = published ? countReactions(note.reactions) : [];
  const mood = published && v.mood ? `${v.mood} ` : '';
  const footer = v.anonymous ? '🕵️ Anónimo' : `${mood}👤 ${note.author}`;
  const height = pad + lines.length * 21 + 10 + 16 + (reactions.length ? 28 : 0) + pad;

  return {
    height,
    draw: (ctx, x, y) => {
      ctx.save();
      ctx.shadowColor = 'rgba(15, 23, 42, 0.18)';
      ctx.shadowBlur = 8;
      ctx.shadowOffsetY = 2;
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.roundRect(x, y, w, height, 10);
      ctx.fill();
      ctx.restore();

      const dark = v.onDark;
      ctx.fillStyle = dark ? '#ffffff' : '#1f2937';
      ctx.font = `15px ${family}`;
      ctx.textBaseline = 'alphabetic';
      ctx.textAlign = 'left';
      let ty = y + pad + 15;
      for (const line of lines) {
        ctx.fillText(line, x + pad, ty);
        ty += 21;
      }

      if (sticker) {
        ctx.font = `20px ${FONT}`;
        ctx.fillText(sticker, x + w - pad - 20, y + pad + 16);
      }

      ty += 2;
      ctx.fillStyle = dark ? 'rgba(255,255,255,0.8)' : '#4b5563';
      ctx.font = `12px ${FONT}`;
      ctx.fillText(footer, x + pad, ty + 8);

      if (reactions.length) {
        let rx = x + pad;
        const ry = ty + 16;
        ctx.font = `13px ${FONT}`;
        for (const [emoji, count] of reactions) {
          const label = `${emoji} ${count}`;
          const pw = ctx.measureText(label).width + 14;
          ctx.fillStyle = 'rgba(255,255,255,0.85)';
          ctx.beginPath();
          ctx.roundRect(rx, ry, pw, 22, 11);
          ctx.fill();
          ctx.fillStyle = '#374151';
          ctx.fillText(label, rx + 7, ry + 16);
          rx += pw + 6;
        }
      }
    },
  };
}

/** Mide un grupo (título + sus notas dentro). */
function groupBlock(probe: Ctx, group: BoardGroup, w: number): Block {
  const pad = 10;
  const titleH = 30;
  const inner = group.notes.map((n) => noteBlock(probe, n, w - pad * 2));
  const height = titleH + inner.reduce((a, b) => a + b.height + 8, 0) + pad;

  return {
    height,
    draw: (ctx, x, y) => {
      ctx.save();
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.strokeStyle = '#94a3b8';
      ctx.setLineDash([6, 4]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(x, y, w, height, 12);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = '#334155';
      ctx.font = `bold 15px ${FONT}`;
      ctx.textAlign = 'left';
      let title = `🧩 ${group.title}`;
      while (title.length > 4 && ctx.measureText(title).width > w - pad * 2) title = `${title.slice(0, -2)}…`;
      ctx.fillText(title, x + pad, y + 21);

      let ny = y + titleH;
      for (const block of inner) {
        block.draw(ctx, x + pad, ny);
        ny += block.height + 8;
      }
    },
  };
}

/** Genera una imagen PNG con las 3 columnas del tablero. */
export function renderBoardImage(
  notes: BoardNote[],
  groups: BoardGroup[],
  boardTitle = 'Retrospectiva'
): Promise<Blob | null> {
  const probe = document.createElement('canvas').getContext('2d');
  if (!probe) return Promise.resolve(null);

  const colW = (WIDTH - PAD * 2 - COL_GAP * (COLUMNS.length - 1)) / COLUMNS.length;

  // 1) Medir cada columna (notas sueltas y grupos juntos, en el orden del tablero)
  const noteW = (colW - NOTE_GAP * (PER_ROW - 1)) / PER_ROW;
  type Placed = { block: Block; dx: number; dy: number };
  const columns = COLUMNS.map((col) => {
    const raw = [
      ...notes.filter((n) => n.columnId === col.id).map((n, i) => ({ order: n.order ?? i, group: false, n, g: null as BoardGroup | null })),
      ...groups.filter((g) => g.columnId === col.id).map((g, i) => ({ order: g.order ?? 1000 + i, group: true, n: null as BoardNote | null, g })),
    ].sort((a, b) => a.order - b.order);
    const count = raw.length;
    const placed: Placed[] = [];
    let y = 0;
    let row: { block: Block; dx: number }[] = [];
    const flush = () => {
      if (!row.length) return;
      const h = Math.max(...row.map((r) => r.block.height));
      for (const r of row) placed.push({ block: r.block, dx: r.dx, dy: y });
      y += h + CARD_GAP;
      row = [];
    };
    for (const it of raw) {
      if (it.group && it.g) {
        flush();
        const block = groupBlock(probe, it.g, colW);
        placed.push({ block, dx: 0, dy: y });
        y += block.height + CARD_GAP;
      } else if (it.n) {
        row.push({ block: noteBlock(probe, it.n, noteW), dx: row.length * (noteW + NOTE_GAP) });
        if (row.length === PER_ROW) flush();
      }
    }
    flush();
    const height = COL_HEAD_H + 16 + (placed.length ? y : 50);
    return { col, items: placed, count, height };
  });

  const bodyH = Math.max(...columns.map((c) => c.height));
  const totalHeight = HEADER_H + bodyH + PAD + 20;
  const scale = Math.min(2, MAX_CANVAS_PX / totalHeight);

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(WIDTH * scale);
  canvas.height = Math.round(totalHeight * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) return Promise.resolve(null);
  ctx.scale(scale, scale);

  // 2) Fondo y encabezado
  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(0, 0, WIDTH, totalHeight);
  const gradient = ctx.createLinearGradient(0, 0, WIDTH, 0);
  gradient.addColorStop(0, '#6366f1');
  gradient.addColorStop(1, '#a855f7');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WIDTH, HEADER_H - 30);

  const totalNotes = notes.length + groups.reduce((a, g) => a + g.notes.length, 0);
  ctx.fillStyle = '#ffffff';
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.font = `bold 36px ${FONT}`;
  ctx.fillText(`🗂️ Tablero · ${boardTitle}`, PAD, 58);
  ctx.font = `18px ${FONT}`;
  ctx.fillText(
    `${totalNotes} ${totalNotes === 1 ? 'nota' : 'notas'} · ${groups.length} ${groups.length === 1 ? 'grupo' : 'grupos'} · ${new Date().toLocaleDateString('es', { dateStyle: 'long' })}`,
    PAD,
    84
  );

  // 3) Columnas
  columns.forEach(({ col, items, count }, i) => {
    const x = PAD + i * (colW + COL_GAP);
    ctx.fillStyle = col.color;
    ctx.beginPath();
    ctx.roundRect(x, HEADER_H, colW, COL_HEAD_H, 12);
    ctx.fill();
    ctx.fillStyle = '#111827';
    ctx.font = `bold 20px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(`${col.icon} ${col.title}`, x + 16, HEADER_H + 39);
    ctx.font = `bold 13px ${FONT}`;
    ctx.textAlign = 'right';
    ctx.fillText(`${count} ${count === 1 ? 'elemento' : 'elementos'}`, x + colW - 14, HEADER_H + 39);
    ctx.textAlign = 'left';

    let y = HEADER_H + COL_HEAD_H + 16;
    if (items.length === 0) {
      ctx.fillStyle = '#94a3b8';
      ctx.font = `italic 15px ${FONT}`;
      ctx.fillText('Sin notas', x + 16, y + 24);
    }
    for (const it of items) it.block.draw(ctx, x + it.dx, y + it.dy);
  });

  // 4) Marca de agua (igual que en los accionables)
  ctx.save();
  ctx.globalAlpha = 0.07;
  ctx.fillStyle = '#4338ca';
  ctx.font = `bold 40px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.rotate(-Math.PI / 8);
  const stepX = 420;
  const stepY = 220;
  for (let wy = -WIDTH; wy < totalHeight + WIDTH; wy += stepY) {
    for (let wx = -WIDTH; wx < WIDTH * 2; wx += stepX) {
      ctx.fillText(WATERMARK, wx + ((wy / stepY) % 2) * (stepX / 2), wy);
    }
  }
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = 0.6;
  ctx.fillStyle = '#4338ca';
  ctx.font = `bold 14px ${FONT}`;
  ctx.textAlign = 'right';
  ctx.fillText(`Generado con ${WATERMARK}`, WIDTH - PAD, totalHeight - 14);
  ctx.restore();

  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
}

/** Descarga el PNG del tablero. */
export function downloadBoardImage(blob: Blob) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `tablero-${new Date().toISOString().slice(0, 10)}.png`;
  link.click();
  URL.revokeObjectURL(url);
}
