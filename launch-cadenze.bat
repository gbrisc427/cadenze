@echo off
setlocal
cd /d "%~dp0"

where node >nul 2>nul
if %errorlevel% neq 0 (
  echo Error: Node.js (^>= 22 LTS^) no esta instalado.
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo Instalando dependencias del monorepo...
  call npm install
  if %errorlevel% neq 0 exit /b %errorlevel%
)

if not exist "apps\desktop\dist\main.js" (
  echo Compilando CADENZE...
  call npm run build
  if %errorlevel% neq 0 exit /b %errorlevel%
)

echo Iniciando CADENZE Desktop...
call npm run start --workspace=@cadenze/desktop
