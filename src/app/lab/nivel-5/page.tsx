'use client';

import { createContext, useContext, useState, type ReactNode } from 'react';

// ───────────────────────── 1. CONTEXTO ─────────────────────────
interface ContadorValue {
  contador: number;
  incrementar: () => void;
  reiniciar: () => void;
}

// null = valor por defecto cuando se lee FUERA del provider
const ContadorContext = createContext<ContadorValue | null>(null);

// ───────────────────────── 2. PROVIDER ─────────────────────────
// Dueño del estado: se crea UNA sola vez y se comparte con los hijos
function ContadorProvider({ children }: Readonly<{ children: ReactNode }>) {
  const [contador, setContador] = useState(0);

  const value: ContadorValue = {
    contador,
    incrementar: () => setContador((prev) => prev + 1),
    reiniciar: () => setContador(0),
  };

  return <ContadorContext.Provider value={value}>{children}</ContadorContext.Provider>;
}

// ───────────────────────── 3. HOOK DE CONSUMO ─────────────────────────
function useContador(): ContadorValue {
  const ctx = useContext(ContadorContext);
  if (!ctx) {
    throw new Error('useContador debe usarse dentro de <ContadorProvider>');
  }
  return ctx;
}

// ───────────────────────── 4. CONSUMIDORES ─────────────────────────
// Solo LEE el valor
function Pantalla() {
  const { contador } = useContador();
  return (
    <p className="p-3 bg-blue-50 dark:bg-blue-950/40 text-blue-800 dark:text-blue-200 rounded-md text-sm border border-blue-200 dark:border-blue-800 font-mono">
      Pantalla: {contador}
    </p>
  );
}

// Solo USA las acciones
function Botones() {
  const { incrementar, reiniciar } = useContador();
  return (
    <div className="flex gap-2">
      <button
        type="button"
        onClick={incrementar}
        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg text-sm transition-colors"
      >
        +1
      </button>
      <button
        type="button"
        onClick={reiniciar}
        className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-white font-medium rounded-lg text-sm"
      >
        Reiniciar
      </button>
    </div>
  );
}

// Otro consumidor, anidado más profundo: no recibe props
function Espejo() {
  const { contador } = useContador();
  return (
    <div className="p-3 rounded-md border border-dashed border-gray-300 dark:border-gray-600">
      <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Componente anidado</p>
      <p className="text-sm font-mono text-gray-800 dark:text-white">Espejo: {contador}</p>
    </div>
  );
}

// Contraste: un hook con useState NO comparte estado entre componentes
function ContadorAislado({ nombre }: Readonly<{ nombre: string }>) {
  const [n, setN] = useState(0);
  return (
    <button
      type="button"
      onClick={() => setN(n + 1)}
      className="px-3 py-1 bg-purple-100 dark:bg-purple-900/40 text-purple-800 dark:text-purple-200 rounded-md text-sm font-mono"
    >
      {nombre}: {n}
    </button>
  );
}

// ───────────────────────── 5. PÁGINA ─────────────────────────
export default function Nivel5Contexto() {
  return (
    <div className="p-6 max-w-sm mx-auto my-8 bg-white dark:bg-gray-800 rounded-xl shadow-md space-y-4 border border-gray-200 dark:border-gray-700">
      <h2 className="text-lg font-bold text-gray-800 dark:text-white">
        Nivel 5: Provider y Context
      </h2>

      {/* Todo lo de adentro comparte UN solo contador */}
      <ContadorProvider>
        <Pantalla />
        <Botones />
        <div>
          <Espejo />
        </div>
      </ContadorProvider>

      {/* Fuera del provider: cada uno tiene su propio estado */}
      <div className="space-y-2">
        <p className="text-xs text-gray-500 dark:text-gray-400">
          Sin Context: cada componente crea su propio estado
        </p>
        <div className="flex gap-2">
          <ContadorAislado nombre="A" />
          <ContadorAislado nombre="B" />
        </div>
      </div>
    </div>
  );
}
