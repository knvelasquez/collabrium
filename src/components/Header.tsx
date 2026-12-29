'use client';

import Link from "next/link";
import { useState, useEffect, useRef } from "react";
import { ROUTES } from "@/config/routes";
import BoardTour from "./BoardTour";

interface HeaderProps {
  readonly showTimer?: boolean;
  readonly showParticipants?: boolean;
  readonly timerComponent?: React.ReactNode;
  readonly participantsComponent?: React.ReactNode;
  readonly roomUserName?: string | null;
  readonly onUserLogout?: () => void;
  /** Usa todo el ancho de la pantalla en vez del contenedor centrado. */
  readonly fullWidth?: boolean;
  /** Botones extra al final de la barra (ej. ampliar/reducir). */
  readonly actionsComponent?: React.ReactNode;
  /** Muestra el botón del tour guiado en el centro. */
  readonly showTour?: boolean;
}

export default function Header({ 
  showTimer = false, 
  showParticipants = false,
  timerComponent,
  participantsComponent,
  roomUserName,
  onUserLogout,
  fullWidth = false,
  actionsComponent,
  showTour = false
}: HeaderProps) {
  const [userName, setUserName] = useState<string | null>(null);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const menuRef = useRef<HTMLLIElement>(null);

  useEffect(() => {
    const savedName = localStorage.getItem('retro_user_name');
    setUserName(savedName);

    // Escuchar evento personalizado cuando el nombre cambia
    const handleUserNameChanged = () => {
      const updatedName = localStorage.getItem('retro_user_name');
      setUserName(updatedName);
    };

    window.addEventListener('userNameChanged', handleUserNameChanged);
    return () => window.removeEventListener('userNameChanged', handleUserNameChanged);
  }, []);

  // Cerrar menú cuando haces click fuera
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowUserMenu(false);
      }
    };

    if (showUserMenu) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showUserMenu]);

  const handleLogout = () => {
    localStorage.removeItem('retro_user_name');
    setUserName(null);
    setShowUserMenu(false);
    onUserLogout?.();
    // Disparar evento para que otros componentes se enteren
    window.dispatchEvent(new Event('userNameChanged'));
  };

  return (    
    <header className="w-full bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg">      
      <div className={`${fullWidth ? 'w-full px-6' : 'container mx-auto px-4'} py-4 transition-[padding] duration-300`}>
        <nav className="relative flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center">
              <span className="text-2xl font-bold text-blue-600">C</span>
            </div>
            <Link href={ROUTES.HOME} className="text-2xl font-bold hover:text-blue-100 transition-colors">
              Collabrium
            </Link>
          </div>

          {/* Timer y Participantes para la sala */}
          {(showTimer || showParticipants) && (
            <div className="flex min-w-0 flex-1 items-center gap-4 px-4">
              {/* Timer en el centro */}
              {showTimer && timerComponent}
              
              {/* Participantes - toman el espacio restante */}
              {showParticipants && (
                <div className="min-w-0 flex-1">
                  {participantsComponent}
                </div>
              )}
            </div>
          )}

          {actionsComponent && <div className="flex shrink-0 items-center">{actionsComponent}</div>}

          {/* Navegación normal */}
          {!showTimer && !showParticipants && (
            <ul className="flex items-center space-x-6">              
              {userName ? (
                <li className="relative" ref={menuRef}>
                  <button
                    type="button"
                    onClick={() => setShowUserMenu(!showUserMenu)}
                    className="flex items-center space-x-2 bg-white/20 hover:bg-white/30 text-white px-4 py-2 rounded-lg font-medium transition-colors cursor-pointer"
                  >
                    <span>👤 {userName}</span>
                    <span className={`transform transition-transform ${showUserMenu ? 'rotate-180' : ''}`}>
                      ▼
                    </span>
                  </button>
                  
                  {/* Dropdown Menu */}
                  {showUserMenu && (
                    <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-xl z-50 overflow-hidden">                      
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="w-full text-left px-4 py-3 text-red-600 hover:bg-red-50 font-medium transition-colors flex items-center space-x-2"
                      >
                        <span>Cerrar Sesión</span>
                      </button>
                    </div>
                  )}
                </li>
              ) : null}
            </ul>
          )}
        </nav>      
      </div>
    </header>
  );
}
