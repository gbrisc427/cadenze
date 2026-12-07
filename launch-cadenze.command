#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR"

if ! command -v node >/dev/null 2>&1; then
  echo "Error: Node.js (>= 22 LTS) no esta instalado."
  exit 1
fi

if [ ! -d "node_modules" ]; then
  echo "Instalando dependencias del monorepo..."
  npm install
fi

if [ ! -f "apps/desktop/dist/main.js" ] || [ ! -f "apps/web/dist/cadenze-web/browser/index.html" ]; then
  echo "Compilando CADENZE..."
  npm run build
fi

echo "Iniciando CADENZE Desktop..."
npm run start --workspace=@cadenze/desktop
