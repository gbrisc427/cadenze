<div align="center">
  <img src="assets/brand/logo.svg" alt="CADENZE" width="96" height="96" />
  <h1>CADENZE</h1>
  <p>Aplicación de escritorio local y offline-first para journaling continuo en Markdown, telemetría cuantitativa de hábitos y estados, metas y analítica local.</p>

  <p>
    <img src="https://img.shields.io/badge/version-0.1.0--beta.0-78A6C2?style=flat-square" alt="Version 0.1.0-beta.0" />
    <img src="https://github.com/gbrisc427/cadenze/actions/workflows/ci.yml/badge.svg" alt="CI" />
    <img src="https://github.com/gbrisc427/cadenze/actions/workflows/release.yml/badge.svg" alt="Release" />
    <img src="https://img.shields.io/badge/platform-macOS%20%7C%20Windows-1B435C?style=flat-square" alt="Platforms" />
    <img src="https://img.shields.io/badge/electron-35.7.5-47848F?style=flat-square&logo=electron&logoColor=white" alt="Electron 35.7.5" />
    <img src="https://img.shields.io/badge/angular-22-DD0031?style=flat-square&logo=angular&logoColor=white" alt="Angular 22" />
    <img src="https://img.shields.io/badge/node.js-%3E%3D22%20LTS-339933?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node.js 22 LTS" />
    <img src="https://img.shields.io/badge/typescript-strict-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript Strict" />
    <img src="https://img.shields.io/badge/tailwind%20css-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4" />
    <img src="https://img.shields.io/badge/zod-3.24-3E67B1?style=flat-square" alt="Zod" />
    <img src="https://img.shields.io/badge/vitest-unit%20tests-6E9F18?style=flat-square&logo=vitest&logoColor=white" alt="Vitest" />
  </p>
</div>

---

## Índice

1. [Visión General y Alcance](#visión-general-y-alcance)
2. [Especificación Funcional por Módulo](#especificación-funcional-por-módulo)
   - [Bóveda Local y Onboarding](#bóveda-local-y-onboarding)
   - [Journaling Continuo (`RF-JRN`)](#journaling-continuo-rf-jrn)
   - [Hábitos (`RF-HAB`)](#hábitos-rf-hab)
   - [Estados Personalizados (`RF-EST`)](#estados-personalizados-rf-est)
   - [Metas (`RF-MET`)](#metas-rf-met)
   - [Analíticas y Grafo de Relaciones (`RF-ANA`, `RF-VIN`)](#analíticas-y-grafo-de-relaciones-rf-ana-rf-vin)
   - [Manual y Preferencias (`RF-USER`)](#manual-y-preferencias-rf-user)
3. [Arquitectura del Sistema](#arquitectura-del-sistema)
   - [Topología del Monorepo](#topología-del-monorepo)
   - [Arquitectura Hexagonal (`@cadenze/desktop`)](#arquitectura-hexagonal-cadenzedesktop)
   - [Arquitectura Frontend y Gateways (`@cadenze/web`)](#arquitectura-frontend-y-gateways-cadenzeweb)
4. [Contratos IPC (`42` canales)](#contratos-ipc-42-canales)
5. [Persistencia Local en Disco](#persistencia-local-en-disco)
6. [Modelo de Seguridad](#modelo-de-seguridad)
7. [Stack Tecnológico y Matriz de Dependencias](#stack-tecnológico-y-matriz-de-dependencias)
8. [Atajos de Teclado Globales](#atajos-de-teclado-globales)
9. [Identidad Visual y Tokens de Diseño](#identidad-visual-y-tokens-de-diseño)
10. [Instalación y Scripts](#instalación-y-scripts)
11. [Testing](#testing)
12. [Empaquetado Nativo y CI/CD](#empaquetado-nativo-y-cicd)
13. [Primer Arranque de Binarios sin Firma](#primer-arranque-de-binarios-sin-firma)

---

## Visión General y Alcance

**CADENZE BETA v0.1** es una aplicación de escritorio **100 % local y offline-first** para **macOS** y **Windows**. No requiere autenticación, servidores remotos ni motores de base de datos externos: toda la información reside en un directorio local seleccionado por el usuario (**Bóveda CADENZE**), combinando archivos Markdown (`.md`) para el diario y JSON validado con Zod (`.cadenze/`) para configuración, catálogos y series temporales mensuales.

El sistema articula tres dominios integrados:

- **Journaling cualitativo (`RF-JRN`):** documento diario único en Markdown continuo con marcas temporales editables, autoguardado asíncrono, búsqueda clasificada y exportación `.md`/`.zip`.
- **Telemetría cuantitativa (`RF-HAB`, `RF-EST`):** hábitos booleanos/discretos y estados numéricos personalizados almacenados mediante **Bucket Pattern mensual**, con distinción estricta entre `null` (omisión) y `0` (valor real).
- **Planificación y vinculación (`RF-MET`, `RF-VIN`, `RF-ANA`):** metas con fecha límite obligatoria, máquina de 4 estados, 3 motores de cálculo automático, cuadro analítico Bento Grid 2D y grafo interactivo de relaciones.

El monorepo mantiene fronteras estrictas para permitir la extracción futura de `apps/web` como repositorio independiente (`cadenze-web`) sustituyendo los adaptadores IPC por clientes HTTP hacia una API remota (`cadenze-api`) sin reescribir la capa de interfaz.

---

## Especificación Funcional por Módulo

### Bóveda Local y Onboarding

- **Rutas:** `/welcome` (sin bóveda activa), `/settings` (reubicación).
- **Guarda de acceso (`VaultGuard`):** consulta el estado de la bóveda al navegar a cualquier ruta protegida; si no existe una ruta válida en `app-state.json`, redirige a `/welcome`.
- **Operaciones:** selección de carpeta mediante diálogo nativo, creación de bóveda nueva, apertura de bóveda existente (validación de `.cadenze/` y `journals/`) y reubicación desde `/settings` con recarga de estado en memoria.
- **Onboarding idempotente (`seedOnboarding`):** al crear una bóveda nueva genera una nota de bienvenida en Markdown, 1 hábito de ejemplo y 1 estado de ejemplo editables y borrables; tras fijar `onboardingCompleted: true`, no se vuelven a regenerar.

### Journaling Continuo (`RF-JRN`)

- **Ruta:** `/dashboard`.
- **Formato de fichero:** entrada diaria única en `journals/YYYY/MM/YYYY-MM-DD.md`.
- **Secciones cronológicas:** delimitadas por encabezados `HH:mm <separador>` (utilizando el separador configurado en `RF-USER-05`). Inserción rápida de sección con marca temporal automática o edición manual.
- **Normalización ante edición externa:** el texto situado por encima del primer separador se suprime y el documento se normaliza; el texto añadido por debajo del último separador se asigna a la última sección.
- **Autoguardado:** pipeline RxJS con `debounceTime(5000)` + `distinctUntilChanged()`, acompañado de indicador de estado (pendiente, guardando, guardado, error).
- **Restricciones:** límite máximo de `2 MB` por archivo diario; días pasados en modo solo lectura con desbloqueo explícito mediante confirmación.
- **Vista previa sanitizada:** renderizado en vivo con `Marked` + `DomSanitizer`, con bloqueo de imágenes (`<img>` / sintaxis multimedia Markdown).
- **Referencias cruzadas (`RF-JRN-07`):** inserción y resolución de referencias hacia hábitos, estados y metas registradas.
- **Búsqueda clasificada:** filtrado local sobre índice mensual por modo (`all`, `heading`, `tag`, `text`).
- **Exportación (`RF-JRN-08`):** descarga individual en `.md` o archivado `.zip` (semana, mes, año o completo) mediante `JSZip`.

### Hábitos (`RF-HAB`)

- **Rutas:** `/habits` y panel lateral en `/dashboard`.
- **Tipologías:** booleano (hecho / no hecho) y contador discreto (incremento/decremento y edición directa con umbral mínimo configurable).
- **Recurrencia:** diaria, semanal (lunes–domingo ISO) o mensual con progreso por periodo real (`HabitPeriodProgress`, unidad de racha `d` / `w` / `m`) y periodo de gracia para el ciclo activo.
- **Política temporal:** registro retroactivo permitido; bloqueo estricto de fechas futuras (`date > today` rechazado en dominio).
- **Ciclo de vida:** **archivar** (oculta del panel diario preservando el histórico en buckets) vs **borrar** (elimina definición y purga registros mensuales).
- **Analítica:** porcentaje de cumplimiento según recurrencia, racha actual, racha máxima, total acumulado, media/mínimo/máximo (computando días sin registro como `0` en contadores) y mapas de calor mensuales/anuales.
- **Filtros y ordenación:** filtro por tipo (`ALL`, `BOOLEAN`, `DISCRETE`, `ARCHIVED`), rango de heatmap, ordenación por cobertura o reordenación manual persistida en `habitsCustomOrder`.

### Estados Personalizados (`RF-EST`)

- **Rutas:** `/states` y panel lateral en `/dashboard`.
- **Definición:** escala numérica configurable `[scaleMin, scaleMax]`, unidad y precisión decimal (`decimalPlaces: 0..4`).
- **Semántica `null` vs `0`:** `null` representa omisión voluntaria y se **excluye** del cálculo de media, mínimo y cobertura; `0` se trata como valor numérico real y se **incluye** en todas las métricas.
- **Política temporal:** validación de rango, bloqueo `date > today` y edición retroactiva con recálculo mensual.
- **Ciclo de vida y presentación:** archivado/borrado, evolución temporal por rango, media/mínimo/máximo y reordenación manual persistida en `statesCustomOrder`.

### Metas (`RF-MET`)

- **Rutas:** `/goals` y panel lateral en `/dashboard`.
- **Modelo:** recurrencia configurable (`NONE`, `WEEKLY` lunes–domingo, `MONTHLY` mes calendario), fecha límite (`deadline`) **obligatoria** en metas puntuales (`NONE`) y **opcional** en metas recurrentes, fecha de inicio configurable (`startDate`) y descripción opcional.
- **Evaluación recurrente:** cada ciclo se evalúa de forma independiente exponiendo `periodProgress` (`periodKey`, `periodStart`, `periodEnd`, `completed`, `currentStreak`, `completedPeriods`); los hitos completados por ciclo se almacenan en `milestonePeriodCompletions`.
- **Máquina de 4 estados:** `DRAFT`, `ACTIVE`, `COMPLETED`, `ABANDONED`.
  - Transiciones válidas controladas por dominio (`goal-transitions.ts`) y sincronización automática bidireccional `ACTIVE ↔ COMPLETED` cuando el progreso alcanza o desciende del `100 %`.
- **3 motores de cálculo:**
  1. **Hitos discretos:** lista embebida conmutables (`completed / total`).
  2. **Acumulación de hábito:** progreso derivado de registros del hábito vinculado entre `startDate` y `deadline`.
  3. **Tracking de estado:** progreso derivado del estado vinculado con dirección `AT_LEAST` o `AT_MOST`, excluyendo valores `null`.
- **Vistas y ordenación:** vista Lista y tablero Kanban (`DRAFT | ACTIVE | COMPLETED | ABANDONED`), filtro por estado/tipo, ordenación por progreso/fecha límite o reordenación manual persistida en `goalsCustomOrder`.

### Analíticas y Grafo de Relaciones (`RF-ANA`, `RF-VIN`)

- **Ruta:** `/analytics`.
- **Bento Grid 2D:** cuadrícula de `6` columnas con dimensiones desde `1×1` hasta `6×6`, movimiento y redimensionado por ejes (`E`, `S`, `SE`), filtro temporal global o por widget (`1d`, `7d`, `30d`, `90d`, `180d`, `365d`, `all`) y persistencia de layout en `.cadenze/config.json`.
- **Catálogo de widgets:** anillos de actividad, barras, área, heatmap, barra apilada, KPI configurable (global, hábito, estado o meta), lista TO-DO interactiva, tarjeta destacada de meta/hábito/estado, pulso de conjunto y rutina diaria.
- **Grafo de Relaciones (`RF-VIN-01`):** visualización interactiva de nodos y aristas que conecta hábitos, estados, metas, entradas de diario, referencias cruzadas y `#etiquetas`.

### Manual y Preferencias (`RF-USER`)

- **Rutas:** `/manual` (guía técnica bilingüe integrada con datos de demostración) y `/settings`.
- **Preferencias persistidas en `.cadenze/config.json`:**
  - `username` (1–64 caracteres).
  - `language` (`es` | `en`) con cambio en caliente.
  - `surfaceStyle` (`glass` con vibrancy macOS / acrylic Windows | `solid`) y `glassIntensity` (`0..100`, defecto `70`).
  - `accentColor` (hex `#RRGGBB`, defecto `#78A6C2`, presets configurables).
  - `journalFont` (`sans` | `mono`).
  - `sectionSeparator` (4 presets o cadena personalizada 1–120 caracteres).
  - `soundEffectsEnabled` (booleano) y `soundVolume` (`0..100`, defecto `65`, síntesis local sin recursos externos).
  - Reubicación de bóveda activa.

---

## Arquitectura del Sistema

### Topología del Monorepo

```text
CADENZE/
├── packages/
│   └── shared/                 # @cadenze/shared — Contratos TS, Schemas Zod, IPC_CHANNELS, tokens de marca
├── apps/
│   ├── web/                    # @cadenze/web — SPA Angular Standalone + Signals + Tailwind CSS + RxJS
│   └── desktop/                # @cadenze/desktop — Electron Main/Preload + Arquitectura Hexagonal + FS Adapters
├── assets/
│   └── brand/                  # Identidad vectorial y PNG (logo.svg, logo.png)
├── .github/
│   └── workflows/
│       ├── ci.yml              # Typecheck, tests unitarios y build en push/PR (dev, main)
│       └── release.yml         # Empaquetado macOS (.dmg) y Windows (.exe) en Draft Release
├── launch-cadenze.command      # Lanzador local macOS
├── launch-cadenze.bat          # Lanzador local Windows
├── package.json                # Root npm workspaces
└── tsconfig.base.json          # Configuración TypeScript strict compartida
```

### Arquitectura Hexagonal (`@cadenze/desktop`)

```text
apps/desktop/src/
├── main.ts                     # Ciclo de vida BrowserWindow, seguridad de navegación y registro IPC
├── preload.ts                  # contextBridge limitado exclusivamente a IPC_CHANNELS
├── compositionRoot.ts          # Instanciación única de adaptadores concretos
├── domain/                     # Reglas de negocio puras (cero imports de electron/node:fs)
│   ├── analytics/              # analyticsAggregator.ts
│   ├── goal/                   # goalRules.ts, goalStrategies.ts
│   ├── habit/                  # habitRecurrence, habitStats
│   ├── journal/                # journalDatePolicy, journalParser
│   ├── onboarding/             # onboardingTemplates.ts
│   └── state/                  # stateRules
├── application/
│   ├── ports/                  # Interfaces segregadas (ISP)
│   ├── shared/                 # bucketLoader, idFallback, vaultSession
│   └── use-cases/              # Orquestación pura por dominio (vault, user, journal, habit, state, goal, analytics)
└── infrastructure/
    ├── adapters/               # CryptoIdGenerator, ElectronDialog, JsZipArchiver, SystemClock
    ├── electron/               # windowSecurity.ts
    ├── fs-adapters/            # Adaptadores JSON/MD, atomicWrite.ts, vaultPathGuard.ts, monthlyBucketStore.ts
    └── ipc/                    # registerIpcHandlers.ts con validación Zod en runtime
```

Puertos definidos en `application/ports/`: `AppStatePort`, `VaultPort`, `ConfigPort`, `JournalStoragePort`, `HabitRepositoryPort`, `StateRepositoryPort`, `GoalRepositoryPort`, `GoalStatusSyncPort`, `NativeDialogPort`, `FileExportPort`, `ZipArchiverPort`, `ClockPort`, `IdGeneratorPort`.

### Arquitectura Frontend y Gateways (`@cadenze/web`)

- **Enrutado:** `provideRouter(routes, withHashLocation())` con carga diferida (`loadComponent`) en `/welcome`, `/dashboard`, `/habits`, `/states`, `/goals`, `/analytics`, `/manual` y `/settings`.
- **Inversión de dependencias:** `apps/web` no importa módulos de `electron` ni `node:*`, ni accede directamente a `window.cadenzeApi` desde componentes. Toda I/O atraviesa tokens de inyección (`InjectionToken`):

| Token | Implementación Desktop | Fallback Browser |
|---|---|---|
| `APP_GATEWAY` | `DesktopIpcAppGateway` | `BrowserMockAppGateway` |
| `VAULT_GATEWAY` | `DesktopIpcVaultGateway` | `BrowserMockVaultGateway` |
| `USER_CONFIG_GATEWAY` | `DesktopIpcUserConfigGateway` | `BrowserMockUserConfigGateway` |
| `JOURNAL_GATEWAY` | `DesktopIpcJournalGateway` | `BrowserMockJournalGateway` |
| `HABIT_GATEWAY` | `DesktopIpcHabitGateway` | `BrowserMockHabitGateway` |
| `STATE_GATEWAY` | `DesktopIpcStateGateway` | `BrowserMockStateGateway` |
| `GOAL_GATEWAY` | `DesktopIpcGoalGateway` | `BrowserMockGoalGateway` |
| `ANALYTICS_GATEWAY` | `DesktopIpcAnalyticsGateway` | `BrowserMockAnalyticsGateway` |

`apps/web` es autocontenido (`angular.json`, `package.json`, `tsconfig.json`) para permitir su extracción futura con `git subtree split --prefix=apps/web`.

---

## Contratos IPC (`42` canales)

Todos los canales se declaran en `packages/shared/src/ipc/channels.ts` (`IPC_CHANNELS`) y se validan en runtime mediante esquemas Zod (`packages/shared/src/schemas/`).

| Dominio | Canales | Cantidad |
|---|---|---|
| **App** | `app:ping` | 1 |
| **Vault** | `vault:status`, `vault:select`, `vault:create`, `vault:open`, `vault:relocate` | 5 |
| **Config** | `config:get`, `config:update` | 2 |
| **Journal** | `journal:getDay`, `journal:saveDay`, `journal:addSection`, `journal:deleteSection`, `journal:deleteDay`, `journal:listDates`, `journal:search`, `journal:exportMd`, `journal:exportZip`, `journal:listReferenceables` | 10 |
| **Habit** | `habit:list`, `habit:create`, `habit:update`, `habit:archive`, `habit:delete`, `habit:logDay`, `habit:getDayLogs`, `habit:getMonthlyStats` | 8 |
| **State** | `state:list`, `state:create`, `state:update`, `state:archive`, `state:delete`, `state:logDay`, `state:getDayLogs`, `state:getHistory` | 8 |
| **Goal** | `goal:list`, `goal:create`, `goal:update`, `goal:transitionStatus`, `goal:toggleMilestone`, `goal:delete` | 6 |
| **Analytics** | `analytics:getOverview`, `analytics:getGraph` | 2 |

---

## Persistencia Local en Disco

### Ubicación del puntero de bóveda

- `app.getPath('userData')/app-state.json` almacena `{ activeVaultPath: string | null }` fuera del repositorio y de la bóveda.

### Estructura de la Bóveda CADENZE

```text
<Bóveda CADENZE>/
├── journals/
│   └── YYYY/
│       └── MM/
│           └── YYYY-MM-DD.md           # Entrada diaria continua (límite 2 MB)
└── .cadenze/
    ├── config.json                     # UserConfig (perfil, tema, idioma, separador, Bento Grid, órdenes)
    ├── habits.json                     # Catálogo de hábitos (activos y archivados)
    ├── states.json                     # Catálogo de estados personalizados (activos y archivados)
    ├── goals.json                      # Metas puntuales/recurrentes, hitos embebidos, milestonePeriodCompletions y vínculos
    ├── journal-index/
    │   └── YYYY-MM.json                # Índice mensual de secciones, encabezados y #etiquetas
    ├── habit-logs/
    │   └── YYYY-MM.json                # Bucket Pattern mensual de registros de hábitos
    └── state-logs/
        └── YYYY-MM.json                # Bucket Pattern mensual de registros de estados (null vs 0)
```

### Garantías de integridad

- **Escritura atómica (`atomicWrite.ts`):** toda mutación en disco escribe primero en `<archivo>.tmp` y ejecuta `fs.rename()` sobre el destino final para evitar archivos truncados o corruptos.
- **Anti *Path Traversal* (`vaultPathGuard.ts`):** toda ruta relativa dentro de la bóveda se resuelve y valida mediante `resolveSafeVaultPath(vaultRoot, relativePath)` antes de cualquier operación de E/S.
- **Tolerancia a JSON corrupto:** los adaptadores validan cada lectura contra esquemas Zod y gestionan de forma controlada archivos inválidos.

---

## Modelo de Seguridad

- **Aislamiento de proceso (`BrowserWindow`):**
  - `contextIsolation: true`
  - `nodeIntegration: false`
  - `sandbox: true`
- **Superficie `preload.ts`:** expone únicamente los canales declarados en `IPC_CHANNELS` mediante `contextBridge`.
- **Control de navegación (`windowSecurity.ts`):**
  - `resolveAllowedDevUrl`: permite carga por URL únicamente si `!app.isPackaged`, protocolo `http:` y host `localhost` o `127.0.0.1`.
  - `isAllowedNavigationUrl`: restringe `will-navigate` y `will-redirect` al origen de desarrollo autorizado o al `index.html` local empaquetado.
  - `isAllowedExternalUrl`: autoriza `shell.openExternal` solo para protocolos `https:` y `mailto:`.
  - `setWindowOpenHandler`: deniega ventanas nuevas (`{ action: 'deny' }`).
  - `setPermissionRequestHandler`: deniega permisos del navegador por defecto (`callback(false)`).
- **Validación y sanitización:** validación Zod en runtime sobre payloads IPC y ficheros `.json`, sanitización HTML de Markdown sin imágenes (`DomSanitizer`), bloqueo de registros futuros (`date > today`) y límite de `2 MB` por diario.

---

## Stack Tecnológico y Matriz de Dependencias

### Root Monorepo

| Paquete | Versión | Rol |
|---|---|---|
| `concurrently` | `^9.1.2` | Ejecución simultánea de `@cadenze/web` y `@cadenze/desktop` en `npm run dev` |
| `wait-on` | `^8.0.3` | Espera a `http://localhost:4200` antes de lanzar Electron |
| `typescript` | `^5.8.2` | Compilador TypeScript base del monorepo |

### `@cadenze/shared`

| Paquete | Versión | Rol |
|---|---|---|
| `zod` | `^3.24.2` | Esquemas y validación en runtime de contratos IPC, configuraciones y buckets JSON |

### `@cadenze/desktop`

| Paquete | Versión | Tipo | Rol |
|---|---|---|---|
| `electron` | `^35.1.5` (`35.7.5` fijado en `electron-builder.yml`) | dev | Runtime de escritorio multiplataforma y APIs nativas |
| `electron-builder` | `^26.0.12` | dev | Empaquetado de instaladores `.dmg` (macOS) y `.exe` NSIS/portable (Windows) |
| `jszip` | `^3.10.1` | prod | Generación de archivos `.zip` para exportación de diarios por rango |
| `zod` | `^3.24.2` | prod | Validación de payloads IPC y persistencia JSON |
| `cross-env` | `^7.0.3` | dev | Variables de entorno multiplataforma en scripts npm |
| `typescript` | `^5.8.2` | dev | Compilación de proceso main/preload (`tsc`) |
| `vitest` | `^3.1.1` | dev | Tests unitarios de dominio, adaptadores FS y seguridad IPC |
| `@types/node` | `^22.13.10` | dev | Tipados de Node.js 22 LTS |

### `@cadenze/web`

| Paquete | Versión | Tipo | Rol |
|---|---|---|---|
| `@angular/core`, `common`, `compiler`, `forms`, `platform-browser`, `router` | `^22.3.0` | prod | Framework SPA (Standalone Components, Signals, hash routing) |
| `rxjs` | `~7.8.0` | prod | Autoguardado reactivo (`debounceTime(5000)`, `distinctUntilChanged`) y eventos de router |
| `marked` | `^15.0.7` | prod | Parsing de Markdown a HTML previo a sanitización |
| `@fontsource/sora` | `^5.3.1` | prod | Tipografía local UI/títulos (100 % offline) |
| `@fontsource/source-code-pro` | `^5.3.2` | prod | Tipografía local monoespaciada (editor, horas, tags, métricas) |
| `tslib` | `^2.3.0` | prod | Helpers de runtime TypeScript |
| `tailwindcss` / `@tailwindcss/postcss` / `postcss` | `^4.1.4` / `^8.5.3` | dev | Utilidades CSS y variables dinámicas |
| `@angular/cli` / `@angular/build` / `@angular/compiler-cli` | `^22.3.0` | dev | Toolchain de compilación y testing Angular |
| `vitest` | `^5.0.0` | dev | Ejecución de tests de componentes, servicios y guards |
| `jsdom` | `^31.0.0` | dev | Entorno DOM para tests unitarios de Angular |
| `typescript` | `~6.0.2` | dev | Tipado estricto de `@cadenze/web` |
| `prettier` | `^3.8.1` | dev | Formateo de código |

---

## Atajos de Teclado Globales

Definidos de forma declarativa en `apps/web/src/app/core/services/shortcut-registry.ts` (`MOD` = `Cmd` en macOS, `Ctrl` en Windows):

| Combinación | Grupo | Requiere bóveda | Acción / Ruta |
|---|---|---|---|
| `MOD + K` | General | No | Abrir/cerrar paleta de comandos |
| `MOD + /` | General | No | Abrir/cerrar modal de atajos |
| `MOD + 1` | Navegación | Sí | `/dashboard` |
| `MOD + 2` | Navegación | Sí | `/habits` |
| `MOD + 3` | Navegación | Sí | `/states` |
| `MOD + 4` | Navegación | Sí | `/goals` |
| `MOD + 5` | Navegación | Sí | `/analytics` |
| `MOD + 6` | Navegación | Sí | `/manual` |
| `MOD + ,` | Navegación | Sí | `/settings` |
| `MOD + B` | Paneles | Sí | Mostrar/ocultar panel lateral izquierdo |
| `MOD + I` | Paneles | Sí | Mostrar/ocultar panel inspector derecho |
| `MOD + Shift + N` | Paneles | Sí | Añadir nueva sección al diario |

---

## Identidad Visual y Tokens de Diseño

Definidos en `packages/shared/src/brand.ts` y `apps/web/src/styles.css`:

- **Tipografías (empaquetadas localmente vía `@fontsource`):**
  - `--font-sans`: `Sora` (UI y títulos).
  - `--font-mono`: `Source Code Pro` (editor Markdown, `HH:mm`, separadores, `#tags` y métricas).
- **Paleta base:**

| Token | Variable CSS | Valor |
|---|---|---|
| Fondo principal | `--bg-primary` | `#131112` |
| Texto principal | `--text-primary` | `#EEE3E1` |
| Superficie auxiliar | `--surface-aux` | `#1B435C` |
| Acento por defecto | `--accent-color` | `#78A6C2` |

- **Presets de acento (`PRESET_ACCENT_COLORS`):** `#78A6C2`, `#5FA8D3`, `#6BBF9B`, `#D4A373`, `#B388EB`, `#E07A5F` (configurable por el usuario con cualquier valor `#RRGGBB`).
- **Iconos nativos:**
  - macOS: `apps/desktop/build/icon.icns` (*squircle* `#131112`, resoluciones `16×16` a `512×512@2x`).
  - Windows: `apps/desktop/build/icon.ico` (`16, 24, 32, 48, 64, 128, 256 px`).
  - Web: `assets/brand/logo.svg`, `apps/web/public/logo.svg`, `apps/web/public/logo.png`, `apps/web/public/favicon.ico`.

---

## Instalación y Scripts

### Requisitos

- **Node.js `>= 22.0.0`** (22 LTS recomendado)
- **npm `>= 10`**

### Instalación

```bash
npm install
```

### Scripts principales (`package.json` raíz)

| Script | Acción |
|---|---|
| `npm run dev` | Compila `@cadenze/shared`, limpia caché web y levanta `@cadenze/web` (`:4200`) + Electron |
| `npm run build:shared` | Compila `@cadenze/shared` |
| `npm run build:web` | Compila `@cadenze/web` en modo producción (`apps/web/dist/cadenze-web/browser`) |
| `npm run build:desktop` | Compila `@cadenze/desktop` (`apps/desktop/dist`) |
| `npm run build` | Compila los 3 workspaces en orden (`shared` → `web` → `desktop`) |
| `npm run typecheck` | Compila `shared` y ejecuta `tsc --noEmit` en los 3 workspaces |
| `npm test` | Compila `shared` y ejecuta tests de `@cadenze/desktop` y `@cadenze/web` |
| `npm run package:mac` | Ejecuta `npm run build` y genera `.dmg` en `apps/desktop/release/` |
| `npm run package:win` | Ejecuta `npm run build` y genera instaladores `.exe` (NSIS y portable) en `apps/desktop/release/` |
| `npm run clean:web-cache` | Elimina `apps/web/.angular/cache` |

Lanzadores locales disponibles tras clonar:

- **macOS:** `launch-cadenze.command`
- **Windows:** `launch-cadenze.bat`

---

## Testing

La suite cubre reglas puras de dominio, adaptadores de disco (sobre directorios temporales), contratos/seguridad IPC y componentes Angular con dobles de prueba (`Mock*Gateway`):

| Workspace | Runner | Suites / Tests | Ámbito |
|---|---|---|---|
| `@cadenze/desktop` | `vitest run` | 18 archivos / 67 tests | Dominio puro, `atomicWrite`, JSON corrupto, `vaultOnboarding`, seguridad `main`/`preload`/`ipc`, casos de uso de todos los dominios |
| `@cadenze/web` | `ng test --watch=false` (Vitest + `jsdom`) | 34 archivos / 102 tests | `VaultGuard`, `I18nService`, `KeyboardShortcutsService`, `SoundEffectsService`, `MarkdownPreviewService`, helpers y componentes UI |

Ejecución individual:

```bash
npm run test --workspace=@cadenze/desktop
npm run test --workspace=@cadenze/web -- --watch=false
```

---

## Empaquetado Nativo y CI/CD

### Configuración (`apps/desktop/electron-builder.yml`)

- `appId`: `com.cadenze.desktop`
- `productName`: `CADENZE`
- `electronVersion`: `35.7.5` (fijado explícitamente para resolución determinista en `electron-builder`)
- **macOS:** `target: [dmg]`, `icon: build/icon.icns`, `category: public.app-category.productivity`, `identity: null` (sin firma comercial en Beta v0.1).
- **Windows:** `target: [nsis (x64), portable (x64)]`, `icon: build/icon.ico`, `oneClick: false`, `allowToChangeInstallationDirectory: true`.
- Artefactos de salida: `apps/desktop/release/` (excluido en `.gitignore`).

### Workflows de GitHub Actions

- **`.github/workflows/ci.yml`** (`push` y `pull_request` sobre `dev` y `main`, runner `ubuntu-latest`, Node 22):
  1. `npm ci`
  2. `npm run typecheck`
  3. `npm test`
  4. `npm run build`
- **`.github/workflows/release.yml`** (`push` a `main`, tags `v*` o `workflow_dispatch`, matriz `macos-latest` + `windows-latest`, Node 22):
  1. `npm ci`, `npm run typecheck`, `npm test`
  2. `npm run package:mac` / `npm run package:win`
  3. Publicación de borrador (`draft: true`, `prerelease: true`) en GitHub Releases con `*.dmg`, `*.exe` y `*.blockmap`.

---

## Primer Arranque de Binarios sin Firma

En la versión `0.1.0-beta.0` los instaladores `.dmg` y `.exe` no incluyen certificado comercial de firma de código:

- **macOS (Gatekeeper):** arrastrar `CADENZE.app` a `Aplicaciones`; en el primer arranque ejecutar **clic derecho → Abrir** (o autorizar desde *Ajustes del Sistema → Privacidad y seguridad → Abrir de todas formas*).
- **Windows (SmartScreen):** al ejecutar el instalador `.exe`, seleccionar **Más información → Ejecutar de todas formas**.
