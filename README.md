# Personal Finance Manager

Aplicación web de finanzas personales con **React 19**, **TypeScript**, **Vite 8** y **Tailwind CSS 4**.

## Requisitos

- Node.js 20.19 o superior (recomendado 22, ver `.nvmrc`)

## Puesta en marcha

```bash
npm install
npm run dev
```

`npm install` ejecuta `scripts/setup.mjs`, que crea la configuración de VS Code (`.vscode/`) y el hook de Git (`.husky/pre-commit`) si no existen.

Para activar el hook de commit (lint + formato automático), la carpeta debe ser un repositorio Git. Si no lo es:

```bash
git init
npm run prepare
```

## Scripts

| Script                  | Qué hace                                                |
| ----------------------- | ------------------------------------------------------- |
| `npm run dev`           | Servidor de desarrollo con recarga en caliente          |
| `npm run build`         | Comprueba tipos y genera la versión de producción       |
| `npm run preview`       | Sirve la build de producción en local                   |
| `npm run typecheck`     | Comprueba los tipos de TypeScript                       |
| `npm run lint`          | Analiza el código con ESLint (`lint:fix` para arreglar) |
| `npm run format`        | Formatea todo con Prettier (`format:check` solo revisa) |
| `npm test`              | Tests en modo watch con Vitest                          |
| `npm run test:coverage` | Tests con informe de cobertura                          |
| `npm run check`         | Tipos + lint + formato + tests (lo mismo que haría CI)  |

## Estructura

```
src/
├── app/          # Arranque: App, rutas y router
├── components/
│   ├── ui/       # Componentes base reutilizables (Button, Card…)
│   └── layout/   # Estructura de página (AppLayout)
├── features/     # Un módulo por dominio (transactions, budgets…)
│   └── transactions/
│       ├── components/
│       ├── hooks/
│       ├── types.ts
│       ├── utils.ts
│       └── index.ts   # API pública del módulo
├── hooks/        # Hooks compartidos
├── lib/          # Utilidades (cn, formato de moneda y fechas)
├── pages/        # Vistas asociadas a rutas
├── services/     # Acceso a datos (ahora datos de ejemplo)
├── styles/       # CSS global y tokens de Tailwind (@theme)
├── test/         # Configuración de tests
└── types/        # Tipos globales
```

### Convenciones

- Importa con el alias `@/` (`import { Button } from '@/components/ui'`).
- Cada feature expone lo que necesita el resto de la app desde su `index.ts`; fuera del módulo no se importan sus archivos internos.
- Los tests van junto al archivo que prueban: `Button.tsx` → `Button.test.tsx`.
- Los colores y tokens de diseño se definen en `src/styles/index.css` dentro de `@theme` (p. ej. `--color-brand-600` → `bg-brand-600`).
- Combina clases condicionales con `cn()` de `@/lib/cn`.
- Las variables de entorno van en `.env` (copia `.env.example`) y deben empezar por `VITE_`.

## Editor

Abre la carpeta en VS Code y acepta las extensiones recomendadas (ESLint, Prettier, Tailwind CSS IntelliSense, Vitest). El formato y las correcciones de ESLint se aplican al guardar.
