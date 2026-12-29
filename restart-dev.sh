#!/bin/bash

# Script de desarrollo con HMR optimizado
# Este script limpia la caché y reinicia el servidor para reflejar cambios

echo "🔄 Reiniciando servidor de desarrollo..."

# Matar cualquier proceso de Next.js en ejecución
echo "🛑 Deteniendo procesos anteriores..."
pkill -f "next dev" || true

# Limpiar caché
echo "🧹 Limpiando caché..."
rm -rf .next/cache

# Esperar un momento
sleep 1

# Iniciar servidor
echo "🚀 Iniciando servidor..."
npm run dev

