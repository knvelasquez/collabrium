'use client';

import { useState, useEffect } from 'react';

interface UserNameModalProps {
  isOpen?: boolean;
  onSaveName: (name: string) => void;
}

export default function UserNameModal({ isOpen, onSaveName }: Readonly<UserNameModalProps>) {
  const [inputName, setInputName] = useState<string>('');
  const [showModal, setShowModal] = useState<boolean>(false);

  useEffect(() => {
    // Si la página fuerza a abrirlo (p. ej. al hacer logout)
    if (isOpen) {
      setShowModal(true);
      return;
    }

    // Si no es forzado a abrir, chequear localStorage
    const savedName = localStorage.getItem('retro_user_name');
    if (!savedName) {
      setShowModal(true);
    } else {
      setShowModal(false);
      onSaveName(savedName);
    }
  }, [isOpen, onSaveName]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputName.trim();
    if (trimmed) {
      localStorage.setItem('retro_user_name', trimmed);
      // Disparar evento personalizado para notificar a otros componentes
      window.dispatchEvent(new Event('userNameChanged'));
      onSaveName(trimmed);
      setInputName('');
      setShowModal(false);
    }
  };

  if (!showModal) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl p-6 w-full max-w-md border border-gray-100 dark:border-gray-700">
        <h2 className="text-xl font-bold text-gray-800 dark:text-white mb-2">
          ¡Bienvenido!
        </h2>
        <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">
          Por favor ingresa tu nombre o apodo para identificarte.
        </p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <input
              type="text"
              required
              placeholder="Ejemplo: Maria Perez"
              value={inputName}
              onChange={(e) => setInputName(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none dark:bg-gray-700 dark:text-white"
              autoFocus
            />
          </div>
          <button
            type="submit"
            className="w-full py-2 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-lg shadow transition-colors"
          >
            Aceptar
          </button>
        </form>
      </div>
    </div>
  );
}