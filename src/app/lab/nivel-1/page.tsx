'use client'; // Necesario si usas Next.js App Router

import { useState } from 'react';

export default function Nivel1Toggle() {
  const [isVisible, setIsVisible] = useState(false);

  const toggleVisibilidad = () => {
    setIsVisible(!isVisible);
  };

  return (
    <div className="p-6 max-w-sm mx-auto my-8 bg-white dark:bg-gray-800 rounded-xl shadow-md space-y-4 border border-gray-200 dark:border-gray-700">
      <h2 className="text-lg font-bold text-gray-800 dark:text-white">
        Nivel 1: Toggle de Visibilidad
      </h2>

      <button className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg text-sm transition-colors"
        onClick={toggleVisibilidad} >
        {isVisible ? 'Ocultar Texto' : 'Mostrar Texto'}
      </button>

      {isVisible && (
        <p className="p-3 bg-blue-50 dark:bg-blue-950/40 text-blue-800 dark:text-blue-200 rounded-md text-sm border border-blue-200 dark:border-blue-800">
          🎉 ¡Hola! Este texto se muestra/oculta cambiando el estado, sin tocar el DOM.
        </p>
      )}
    </div>
  );
}
