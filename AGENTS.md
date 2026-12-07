# AGENTS.md — Guía y Normativa para Agentes en CADENZE

Este documento es la referencia obligatoria para cualquier agente de IA o desarrollador que trabaje en el repositorio **CADENZE** (`https://github.com/gbrisc427/cadenze.git`).

---

## 1. REGLA CRÍTICA: PROHIBICIÓN ABSOLUTA DE COMANDOS GIT

> **PROHIBIDO EJECUTAR COMANDOS `git`:**
> Ningún agente tiene permitido ejecutar comandos `git` (`git init`, `git status`, `git add`, `git commit`, `git push`, `git pull`, `git checkout`, `git branch`, etc.) ni herramientas que invoquen `git` por debajo (al usar CLI generators como Angular CLI, pasar siempre `--skip-git`).
>
> Cuando una tarea requiera acciones de control de versiones (commits, creación de ramas, tags o push), **indica al usuario los comandos exactos** para que los ejecute manualmente.
>
> **MENSAJE DE COMMIT OBLIGATORIO TRAS CADA FEATURE O TAREA:**
> Al finalizar cada feature, corrección o tarea completada, el agente **debe proporcionar siempre el texto del commit propuesto** listo para copiar y usar, utilizando obligatoriamente prefijos convencionales (`feature:`, `fix:`, `chore:`, `refactor:`, `docs:`, `test:`, `style:`, `ci:`). Ejemplo:
> `feature: add continuous markdown journal editor with 5s debounce`

---

## 2. Descripción del Proyecto — CADENZE BETA v0.1

**CADENZE** es un sistema de telemetría y gestión personal integral que fusiona tres ejes:
1. **Journaling cualitativo (`RF-JRN`):** Entrada diaria única en Markdown puro (`journals/YYYY/MM/YYYY-MM-DD.md`) con editor continuo, marcas temporales editables (`HH:mm <separador>`), autoguardado con debounce de `5000 ms`, búsqueda local y exportación `.md` / `.zip`.
2. **Seguimiento cuantitativo de Hábitos (`RF-HAB`) y Estados (`RF-EST`):** Hábitos booleanos o discretos con recurrencia/umbral, Estados personalizados con tratamiento estricto de `null` (omisión voluntaria) frente a `0` (valor real), analítica de rachas y mapas de calor almacenados mediante **Bucket Pattern mensual** en JSON.
3. **Metas (`RF-MET`) y Vinculaciones (`RF-VIN`):** Metas con fecha límite obligatoria (`deadline`), máquina de 4 estados (`DRAFT`, `ACTIVE`, `COMPLETED`, `ABANDONED`), 3 mecanismos de cómputo (hitos discretos, acumulación de hábitos, tracking de estado) y grafo interactivo de relaciones.
4. **Perfil y Preferencias (`RF-USER`):** Nombre de usuario, tema oscuro minimalista estilo Obsidian, color de acento configurable en runtime, cambio de idioma en caliente (**Español / Inglés**) y separador de journaling personalizable.

### Alcance de la BETA v0.1
- **Aplicación de escritorio 100 % local y offline-first** para **macOS y Windows** (sin autenticación, sin servidores remotos, sin MongoDB ni S3).
- Todos los datos residen en una carpeta elegida por el usuario (**Bóveda CADENZE**), combinando `.md` para diarios y `.json` dentro de `.cadenze/` para configuración, catálogos y buckets mensuales.
- Al crear una bóveda nueva se ejecuta un **Onboarding inicial** con nota de bienvenida, hábito y estado de ejemplo editables/borrables.

---

## 3. Arquitectura del Monorepo y Futura Evolución Multi-Repo

Actualmente el proyecto es un **monorepo con `npm workspaces`** diseñado con fronteras estrictas para que en el futuro pueda dividirse en **`cadenze-web`** y **`cadenze-api`** sin reescribir la lógica de interfaz:

```text
CADENZE/
├── packages/shared/       # @cadenze/shared — Contratos TS, Schemas Zod, Canales IPC, Tokens de Marca
├── apps/web/              # @cadenze/web    — Frontend Angular Standalone + Signals + Tailwind + RxJS
├── apps/desktop/          # @cadenze/desktop — Main/Preload Electron + Node.js Hexagonal + FS Adapters
├── assets/brand/          # Identidad visual (logos SVG y PNG)
└── .github/workflows/     # CI (ci.yml) y Releases multiplataforma (release.yml)
```

### Regla de Desacoplamiento (`apps/web` ↔ `apps/desktop`)
- **`apps/web` NO debe importar nada de `electron` ni de `node:*`**, ni invocar directamente `window.cadenzeApi` desde componentes UI.
- Toda comunicación externa en Angular pasa por **Gateways / Ports** (`InjectionToken` en `apps/web/src/app/core/gateways/`). En BETA v0.1 se proveen adaptadores `DesktopIpc*Gateway`; en la versión Cloud futura se sustituirán en `app.config.ts` por `Http*Gateway` apuntando a `cadenze-api` (Spring Boot).
- `apps/web` es autocontenido (`angular.json`, `package.json`, `tsconfig.json`) para permitir su extracción futura con `git subtree split --prefix=apps/web`.

---

## 4. Stack Tecnológico

| Capa | Tecnología | Uso |
|---|---|---|
| Lenguaje | **TypeScript** (`strict: true`) | Frontend, `preload`, contratos compartidos y backend local. |
| Desktop & Backend Local | **Electron** + **Node.js 22 LTS** | Ventana nativa multiplataforma y acceso a disco (`node:fs/promises`, `node:path`). |
| Validación | **Zod** | Validación en runtime de contratos IPC y esquemas JSON en disco. |
| Frontend | **Angular** (Standalone + Signals + RxJS) | Interfaz SPA reactiva y autoguardado (`debounceTime(5000)`). |
| Estilos | **Tailwind CSS** + Variables CSS | Estética minimalista oscura estilo Obsidian y acento dinámico. |
| Markdown | **Marked** + `DomSanitizer` | Vista previa en vivo sanitizada y sin soporte de imágenes (`RF-JRN-04`). |
| Exportación | **JSZip** | Exportación `.zip` de diarios por rango temporal (`RF-JRN-08`). |
| Testing | **Vitest** | Tests unitarios de dominio y adaptadores FS sin levantar Electron. |
| Empaquetado y CI/CD | **electron-builder** + **GitHub Actions** | Instaladores `.dmg` (macOS) y `.exe` (Windows) en GitHub Releases. |

---

## 5. Identidad de Marca

- **Tipografías:** `Sora` (UI y títulos) y `Source Code Pro` (editor Markdown, horas `HH:mm`, separadores, `#tags` y métricas).
- **Paleta base:**
  - Fondo principal: `#131112` (`--bg-primary`)
  - Texto principal: `#EEE3E1` (`--text-primary`)
  - Auxiliar / Superficies: `#1B435C` (`--surface-aux`)
  - Acento por defecto: `#78A6C2` (`--accent-color`, configurable por el usuario)

---

## 6. Principios SOLID, Patrones Ejemplares y Buenas Prácticas

### Principios SOLID Aplicados a CADENZE
1. **SRP (Single Responsibility Principle):**
   - Cada módulo/clase tiene una única razón para cambiar: `domain/` solo contiene reglas de negocio puras; `fs-adapters/` solo lectura/escritura en disco; `ipc/` solo validación Zod y despacho hacia casos de uso.
   - En Angular, separa *Smart Components* (orquestan estado/gateways) de *Presentational Components* (solo `input()` / `output()`).
2. **OCP (Open/Closed Principle):**
   - Nuevos mecanismos de cálculo de metas, formatos de exportación o adaptadores de persistencia se añaden implementando los puertos existentes sin modificar el núcleo del dominio.
3. **LSP (Liskov Substitution Principle):**
   - Cualquier implementación de un Gateway Angular (`DesktopIpc*Gateway`, `Mock*Gateway`, futuro `Http*Gateway`) o de un puerto en Node (`JournalStoragePort`, `TelemetryRepositoryPort`) debe respetar exactamente el contrato y semántica de errores/nulos del puerto.
4. **ISP (Interface Segregation Principle):**
   - Puertos y Gateways pequeños y cohesivos por módulo (`VaultPort`, `ConfigPort`, `JournalStoragePort`, `TelemetryRepositoryPort`), nunca un único `GodService`.
5. **DIP (Dependency Inversion Principle):**
   - `application/use-cases` depende exclusivamente de interfaces en `application/ports`, nunca de `fs`, `electron` ni implementaciones concretas.
   - Los componentes Angular dependen de `InjectionToken` (`APP_GATEWAY`, etc.), nunca de `window.cadenzeApi`.

### Patrones Ejemplares y Seguridad Obligatoria
- **Arquitectura Hexagonal (`apps/desktop/src/`):**
  - `domain/`: TypeScript puro, cero imports de `electron` o `node:fs`.
  - `application/ports/` + `application/use-cases/`: orquestación pura.
  - `infrastructure/ipc/` + `infrastructure/fs-adapters/`: adaptadores concretos.
- **Seguridad Electron:**
  - `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true` siempre activos en `BrowserWindow`.
  - `preload.ts` expone únicamente canales declarados en `@cadenze/shared`.
  - Todo payload IPC y todo `.json` de bóveda se valida con **Zod**.
- **Integridad de Disco:**
  - **Escritura atómica:** escribir siempre en `<archivo>.tmp` y renombrar con `fs.rename()` para evitar ficheros corruptos.
  - **Anti *Path Traversal*:** toda ruta relativa dentro de la bóveda debe pasar por `resolveSafeVaultPath(vaultRoot, relativePath)` antes de tocar disco.
- **Calidad de Código:**
  - Sin duplicación de lógica; funciones pequeñas con *early returns*; sin tipos `any`; comentarios explicando el *porqué* no obvio y docstrings concisos en funciones/puertos públicos.
  - Todo código de dominio o adaptador FS nuevo debe incluir tests unitarios en **Vitest** verificando casos límite (p. ej. `null` vs `0` en estados, bloqueo de fechas futuras, *path traversal*).
