'use client';

import { useState } from 'react';

const MENSAJES = [
  '👋 Hola, este es el primer mensaje',
  '⚛️ El estado guarda qué mensaje se muestra',
  '🔁 Cada clic cambia el estado y React vuelve a renderizar',
  '🎉 ¡Este es el último mensaje!',
  'mensaje de prueba'
];

export default function Nivel2Mensajes() {
  // Índice del mensaje actual; null = todavía no se ha mostrado ninguno
  const [indice, setIndice] = useState<number | null>(null);

  const mostrarSiguiente = () => {
    setIndice((prev) => {
      if (prev === null) return 0;
      // Tras el último mensaje, vuelve al primero
      return (prev + 1) % MENSAJES.length;
    });
  };

  // Dato derivado: el mensaje que corresponde al índice
  const mensajeActual = indice === null ? null : MENSAJES[indice];

  return (
    <div className="p-6 max-w-sm mx-auto my-8 bg-white dark:bg-gray-800 rounded-xl shadow-md space-y-4 border border-gray-200 dark:border-gray-700">
      <h2 className="text-lg font-bold text-gray-800 dark:text-white">
        Nivel 2: Lista de mensajes
      </h2>

      <button
        type="button"
        onClick={mostrarSiguiente}
        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg text-sm transition-colors">
        Aceptar 
      </button>

      {mensajeActual && (
        <p className="p-3 bg-blue-50 dark:bg-blue-950/40 rounded-md text-sm border border-blue-200 dark:border-blue-800">
          <span className="text-blue-800 dark:text-blue-200">{mensajeActual}</span>
        </p>
      )}
    </div>
  );
}
