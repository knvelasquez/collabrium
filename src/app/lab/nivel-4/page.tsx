'use client';

import { useEffect, useState } from 'react';

// Genera un color HSL aleatorio (vivo y legible)
const colorAleatorio = () => `hsl(${Math.floor(Math.random() * 360)}, 80%, 55%)`;
const tamanoAleatorio = () => 40 + Math.floor(Math.random() * 120); // 40–160 px

interface Circulo {
  x: number;
  y: number;
  color: string;
  tamano: number;
}

export default function Nivel4Circulo() {
  // null hasta el primer movimiento: el servidor y el primer render del
  // cliente coinciden (sin círculo) y no hay error de hidratación.
  const [circulo, setCirculo] = useState<Circulo | null>(null);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      setCirculo((prev) => ({
        x: e.clientX,
        y: e.clientY,
        color: colorAleatorio(), // cambia en cada movimiento
        tamano: prev?.tamano ?? tamanoAleatorio(), // se fija una sola vez
      }));
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  return (
    <div className="p-6 max-w-sm mx-auto my-8 bg-white dark:bg-gray-800 rounded-xl shadow-md space-y-2 border border-gray-200 dark:border-gray-700">
      <h2 className="text-lg font-bold text-gray-800 dark:text-white">
        Nivel 4: Círculo que sigue al cursor
      </h2>
      <p className="text-sm text-gray-600 dark:text-gray-300">
        Mueve el mouse por la pantalla.
      </p>

      {circulo && (
        <div
          className="fixed top-0 left-0 rounded-full pointer-events-none"
          style={{
            width: circulo.tamano,
            height: circulo.tamano,
            backgroundColor: circulo.color,
            // translate centra el círculo en el cursor
            transform: `translate(${circulo.x - circulo.tamano / 2}px, ${circulo.y - circulo.tamano / 2}px)`,
          }}
        />
      )}
    </div>
  );
}
