'use client';

import { useEffect, useState } from 'react';

export default function Nivel3Coordenadas() {
  // Posición actual del cursor en píxeles
  const [pos, setPos] = useState({ x: 0, y: 0 });

   useEffect(() => {
    /*const handleMouseMove = (e: MouseEvent) => {
      setPos({ x: e.clientX, y: e.clientY });
    };*/

    // Suscripción al mundo exterior (el navegador)
    //window.addEventListener('mousemove', handleMouseMove);

    // Limpieza: se ejecuta al desmontar el componente
    //return () => window.removeEventListener('mousemove', handleMouseMove);
   }, []);

  return (
    <div className="p-6 max-w-sm mx-auto my-8 bg-white dark:bg-gray-800 rounded-xl shadow-md space-y-4 border border-gray-200 dark:border-gray-700">
      <h2 className="text-lg font-bold text-gray-800 dark:text-white">
        Nivel 3: Coordenadas del cursor
      </h2>

      <p className="p-3 bg-blue-50 dark:bg-blue-950/40 text-blue-800 dark:text-blue-200 rounded-md text-sm border border-blue-200 dark:border-blue-800 font-mono">
        X: {pos.x} &nbsp;|&nbsp; Y: {pos.y}
      </p>
    </div>
  );
}
