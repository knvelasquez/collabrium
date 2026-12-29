#!/bin/bash

# Script para iniciar el servidor de desarrollo con HMR optimizado
echo "🚀 Iniciando servidor de desarrollo con HMR optimizado..."

# Limpiar caché y archivos temporales
echo "🧹 Limpiando archivos temporales..."
rm -rf .next/cache
rm -rf node_modules/.cache

# Iniciar Next.js en modo desarrollo
echo "✨ Iniciando Next.js..."
NODE_ENV=development next dev

# Nota: Para usar --turbo (Turbopack) necesitas Node.js v20 o superior
