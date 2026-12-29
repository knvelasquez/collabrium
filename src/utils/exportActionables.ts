import type { Actionable } from '@/types/actionable';

type Ctx = CanvasRenderingContext2D;

/** Parte un texto en líneas que caben en `maxWidth` (respeta los saltos de línea). */
export function wrapText(ctx: Ctx, text: string, maxWidth: number): string[] {
  const lines: string[] = [];
  for (const paragraph of text.split('\n')) {
    if (!paragraph.trim()) {
      lines.push('');
      continue;
    }
    let current = '';
    for (const word of paragraph.split(/\s+/)) {
      const test = current ? `${current} ${word}` : word;
      if (ctx.measureText(test).width <= maxWidth || !current) {
        current = test;
      } else {
        lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

const WIDTH = 1200;
const PAD = 48;
const CARD_PAD = 24;
const GAP = 20;
const HEADER_H = 130;
const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
/** Texto de la marca de agua de las imágenes exportadas. */
export const WATERMARK = 'Collabrium';

/** Genera una imagen PNG (Blob) con todos los accionables. */
export function renderActionablesImage(
  items: Actionable[],
  reactionsByOrigin: Record<string, Record<string, number>> = {},
  boardTitle = 'Retrospectiva'
): Promise<Blob | null> {
  if (items.length === 0) return Promise.resolve(null);

  const scale = 2;
  const probe = document.createElement('canvas').getContext('2d');
  if (!probe) return Promise.resolve(null);

  const textWidth = WIDTH - PAD * 2 - CARD_PAD * 2 - 8;

  // 1) Medir cada tarjeta para conocer el alto total
  const layouts = items.map((item) => {
    probe.font = `bold 24px ${FONT}`;
    const titleLines = wrapText(probe, item.title, textWidth);
    probe.font = `18px ${FONT}`;
    const descLines = item.description ? wrapText(probe, item.description, textWidth) : [];
    const reactions = Object.entries(reactionsByOrigin[item.originId] ?? {});
    const height =
      CARD_PAD * 2 +
      titleLines.length * 32 +
      (descLines.length ? 12 + descLines.length * 26 : 0) +
      (reactions.length ? 40 : 0) +
      16 +
      22;
    return { item, titleLines, descLines, reactions, height };
  });

  const totalHeight =
    HEADER_H + layouts.reduce((acc, l) => acc + l.height + GAP, 0) + PAD;

  const canvas = document.createElement('canvas');
  canvas.width = WIDTH * scale;
  canvas.height = totalHeight * scale;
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

  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 36px ${FONT}`;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(`🎯 Accionables · ${boardTitle}`, PAD, 60);
  ctx.font = `18px ${FONT}`;
  ctx.fillText(
    `${items.length} ${items.length === 1 ? 'accionable' : 'accionables'} · ${new Date().toLocaleDateString('es', { dateStyle: 'long' })}`,
    PAD,
    88
  );

  // 3) Tarjetas
  let y = HEADER_H;
  layouts.forEach(({ item, titleLines, descLines, reactions, height }, index) => {
    const x = PAD;
    const w = WIDTH - PAD * 2;

    ctx.shadowColor = 'rgba(15, 23, 42, 0.12)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 3;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(x, y, w, height, 14);
    ctx.fill();
    ctx.shadowColor = 'transparent';

    // Franja de color
    ctx.fillStyle = '#6366f1';
    ctx.beginPath();
    ctx.roundRect(x, y, 8, height, [14, 0, 0, 14]);
    ctx.fill();

    let ty = y + CARD_PAD + 24;
    const tx = x + CARD_PAD + 8;

    ctx.fillStyle = '#0f172a';
    ctx.font = `bold 24px ${FONT}`;
    titleLines.forEach((line, i) => {
      ctx.fillText(i === 0 ? `${index + 1}. ${line}` : line, tx, ty);
      ty += 32;
    });

    if (descLines.length) {
      ty += 12 - 4;
      ctx.fillStyle = '#334155';
      ctx.font = `18px ${FONT}`;
      descLines.forEach((line) => {
        ctx.fillText(line, tx, ty);
        ty += 26;
      });
    }

    // Reacciones recibidas: "pastillas" con emoji y cantidad
    if (reactions.length) {
      ty += 8;
      let rx = tx;
      ctx.font = `16px ${FONT}`;
      for (const [emoji, count] of reactions) {
        const label = `${emoji} ${count}`;
        const pillW = ctx.measureText(label).width + 20;
        ctx.fillStyle = '#eef2ff';
        ctx.beginPath();
        ctx.roundRect(rx, ty - 4, pillW, 28, 14);
        ctx.fill();
        ctx.fillStyle = '#3730a3';
        ctx.fillText(label, rx + 10, ty + 16);
        rx += pillW + 8;
      }
      ty += 32;
    }

    ty += 16;
    ctx.fillStyle = '#64748b';
    ctx.font = `14px ${FONT}`;
    ctx.fillText(item.assignee ? `👤 Asignado a: ${item.assignee}` : 'Sin asignar', tx, ty);

    y += height + GAP;
  });

  // 4) Marca de agua: texto en diagonal repetido sobre todo el contenido (el PNG la lleva integrada)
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

  // Sello visible abajo a la derecha
  ctx.save();
  ctx.globalAlpha = 0.6;
  ctx.fillStyle = '#4338ca';
  ctx.font = `bold 14px ${FONT}`;
  ctx.textAlign = 'right';
  ctx.fillText(`Generado con ${WATERMARK}`, WIDTH - PAD, totalHeight - 18);
  ctx.restore();

  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
}

/** Descarga un PNG ya generado. */
export function downloadActionablesImage(blob: Blob) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `accionables-${new Date().toISOString().slice(0, 10)}.png`;
  link.click();
  URL.revokeObjectURL(url);
}
