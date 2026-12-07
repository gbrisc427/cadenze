# CADENZE (BETA v0.1)

Motor de telemetría y gestión personal integral **100 % local y offline-first** para macOS y Windows, que fusiona **Journaling continuo en Markdown**, **Hábitos y Estados con Bucket Pattern mensual** y **Metas con máquina de estados**.

---

## Arquitectura del Monorepo

```text
CADENZE/
├── packages/shared/   # @cadenze/shared  — Contratos TypeScript, Schemas Zod, Canales IPC y Tokens de Marca
├── apps/web/          # @cadenze/web     — Frontend Angular (Standalone + Signals + Tailwind CSS + RxJS)
├── apps/desktop/      # @cadenze/desktop — Main/Preload Electron + Node.js Hexagonal + FS Adapters
└── assets/brand/      # Identidad visual de marca
```

Esta estructura permite desarrollar y empaquetar la BETA v0.1 en un único repositorio manteniendo `apps/web` desacoplado mediante el patrón Gateway (`InjectionToken`) para una futura migración multi-repo (`cadenze-web` + `cadenze-api`).

---

## Requisitos

- **Node.js 22 LTS** o superior y **npm 10+**

## Comandos Principales

```bash
# Instalar dependencias de todos los workspaces
npm install

# Arrancar entorno de desarrollo (Angular HMR :4200 + ventana Electron)
npm run dev

# Comprobar tipos en los 3 workspaces
npm run typecheck

# Ejecutar tests unitarios (Vitest)
npm test

# Compilar todo el monorepo (shared -> web -> desktop)
npm run build

# Generar instaladores nativos (sin firmar en BETA v0.1)
npm run package:mac
npm run package:win
```

También puedes iniciar la aplicación con doble clic tras clonar el repositorio usando:
- **macOS:** `launch-cadenze.command`
- **Windows:** `launch-cadenze.bat`

---

## Primer Arranque de Binarios (BETA v0.1 sin firma digital)

En esta fase Beta los instaladores `.dmg` y `.exe` publicados en GitHub Releases no cuentan con certificado de firma comercial:
- **macOS (Gatekeeper):** Arrastra `CADENZE.app` a Aplicaciones. La primera vez, haz **clic derecho → Abrir** (o ve a *Ajustes del Sistema → Privacidad y seguridad → Abrir de todas formas*).
- **Windows (SmartScreen):** Al ejecutar el instalador `.exe`, pulsa **Más información → Ejecutar de todas formas**.
