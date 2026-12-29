'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useLiveCursorsContext } from '@/hooks/LiveCursorsProvider';
import { useUseLimit } from '@/hooks/useUseLimit';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  spin: number;
  color: string;
  life: number;
  emoji?: string;
}

const COLORS = ['#ef4444', '#f59e0b', '#eab308', '#22c55e', '#3b82f6', '#a855f7', '#ec4899'];
const PARTICLES = 120;
const GRAVITY = 0.25;

/**
 * Menú de click derecho con una única opción: tirar confeti.
 * El confeti sale desde el punto donde se hizo click.
 */
export default function ConfettiContextMenu() {
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<Particle[]>([]);
  const rafRef = useRef<number | null>(null);
  const { sendConfetti } = useLiveCursorsContext();
  // 3 confetis y luego 60 s de espera
  const { tryUse } = useUseLimit(3, 60_000);
  const [waitTip, setWaitTip] = useState<{ x: number; y: number; secs: number } | null>(null);
  const tipTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const animate = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    particlesRef.current = particlesRef.current.filter(
      (p) => p.life > 0 && p.y < canvas.height + 20
    );

    for (const p of particlesRef.current) {
      p.vy += GRAVITY;
      p.vx *= 0.99;
      p.x += p.vx;
      p.y += p.vy;
      p.rotation += p.spin;
      p.life -= 1;

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.globalAlpha = Math.min(1, p.life / 30);
      if (p.emoji) {
        ctx.font = `${p.size * 2.5}px serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(p.emoji, 0, 0);
      } else {
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      }
      ctx.restore();
    }

    if (particlesRef.current.length > 0) {
      rafRef.current = requestAnimationFrame(animate);
    } else {
      rafRef.current = null;
    }
  }, []);

  const throwConfetti = useCallback(
    (originX: number, originY: number) => {
      for (let i = 0; i < PARTICLES; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 4 + Math.random() * 9;
        particlesRef.current.push({
          x: originX,
          y: originY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 6,
          size: 6 + Math.random() * 6,
          rotation: Math.random() * Math.PI,
          spin: (Math.random() - 0.5) * 0.4,
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
          life: 90 + Math.random() * 60,
        });
      }
      rafRef.current ??= requestAnimationFrame(animate);
    },
    [animate]
  );

  // Confeti lanzado por OTROS usuarios (llega por el socket como evento de ventana)
  useEffect(() => {
    const onRemote = (e: Event) => {
      const { x, y } = (e as CustomEvent<{ x: number; y: number }>).detail;
      throwConfetti(x * window.innerWidth, y * window.innerHeight);
    };
    window.addEventListener('remote-confetti', onRemote);
    return () => window.removeEventListener('remote-confetti', onRemote);
  }, [throwConfetti]);

  // Explosión del emoji de cursor al terminar sus 2 s: confeti + copias del emoji
  useEffect(() => {
    const onBurst = (e: Event) => {
      const { x, y, emoji } = (e as CustomEvent<{ x: number; y: number; emoji: string }>).detail;
      throwConfetti(x, y);
      for (let i = 0; i < 14; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 3 + Math.random() * 7;
        particlesRef.current.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 5,
          size: 8 + Math.random() * 6,
          rotation: 0,
          spin: 0,
          color: '#fff',
          life: 70 + Math.random() * 40,
          emoji,
        });
      }
      rafRef.current ??= requestAnimationFrame(animate);
    };
    window.addEventListener('emoji-burst', onBurst);
    return () => window.removeEventListener('emoji-burst', onBurst);
  }, [throwConfetti, animate]);

  // Ajusta el canvas al tamaño de la ventana
  useEffect(() => {
    const resize = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);

  // Abre el menú con click derecho y lo cierra con click, Escape o scroll
  useEffect(() => {
    const onContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      // Evita que el menú se salga de la pantalla
      const x = Math.min(e.clientX, window.innerWidth - 180);
      const y = Math.min(e.clientY, window.innerHeight - 56);
      setMenu({ x, y });
    };
    const close = () => setMenu(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenu(null);
    };

    window.addEventListener('contextmenu', onContextMenu);
    window.addEventListener('click', close);
    window.addEventListener('scroll', close, true);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('contextmenu', onContextMenu);
      window.removeEventListener('click', close);
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('keydown', onKey);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return (
    <>
      <canvas
        ref={canvasRef}
        aria-label="Animación de confeti"
        className="pointer-events-none fixed inset-0 z-[10000]"
      />

      {waitTip && (
        <div
          role="alert"
          className="pointer-events-none fixed z-[10001] whitespace-nowrap rounded-lg bg-gray-900 px-3 py-1.5 text-xs font-semibold text-white shadow-xl"
          style={{ left: waitTip.x + 16, top: waitTip.y + 12 }}
        >
          ⏱️ Debes esperar {waitTip.secs} s para tirar más confeti
        </div>
      )}

      {menu && (
        <div
          role="menu"
          className="fixed z-[10001] w-44 rounded-lg border border-gray-200 bg-white p-1 shadow-xl dark:border-gray-700 dark:bg-gray-800"
          style={{ left: menu.x, top: menu.y }}
        >
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              const wait = tryUse();
              if (wait > 0) {
                setWaitTip({ x: menu.x, y: menu.y, secs: wait });
                if (tipTimer.current) clearTimeout(tipTimer.current);
                tipTimer.current = setTimeout(() => setWaitTip(null), 2500);
                setMenu(null);
                return;
              }
              throwConfetti(menu.x, menu.y);
              sendConfetti(menu.x / window.innerWidth, menu.y / window.innerHeight);
              setMenu(null);
            }}
            className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm font-medium text-gray-800 hover:bg-gray-100 dark:text-gray-100 dark:hover:bg-gray-700"
          >
            <span>🎉</span>
            <span>Tirar confeti</span>
          </button>
        </div>
      )}
    </>
  );
}
