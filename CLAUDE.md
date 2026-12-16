# Velto

La app se llama **Velto** (el repositorio y las tablas `pfm_` de Supabase conservan el nombre antiguo; no se renombran para no perder datos).

## Selectores: siempre Liquid Glass

Todo control que elija entre varias opciones (segmentados, filtros, pestañas, periodos,
categorías, iconos, colores…) usa el sistema de `src/components/ui/glass/`. No crear
indicadores de selección propios (`layoutId`, fondos o anillos de "seleccionado").

- Elección única → `ChoiceGroup` + `ChoiceOption` (o `SegmentedControl` para una fila de
  pocas opciones con texto). Dan `role="radiogroup"`, teclado (flechas, también en
  cuadrícula; Inicio/Fin), el cristal que se desliza y `prefers-reduced-motion`.
  Ajustes: `radius` (esquinas de la cápsula), `outset` (cristal mayor que la opción),
  `tint` (matiz). La opción elegida no lleva fondo propio: la marca el cristal. El cristal
  se puede agarrar y soltar sobre otra opción; para el aspecto de "elegida" usar
  `data-highlighted:` (o el argumento de `children`), que sigue al cristal al arrastrarlo.
- Navegación o casos que no son radios (enlaces, p. ej. `TabBar`) → `useGlassIndicator`
  - `GlassCapsule`, marcando cada destino con `data-glass-key`.
- Estilos del cristal: `.liquid-glass*` en `src/styles/index.css` (color: `--glass-color`).
- No usar Liquid Glass en botones normales ni en campos de texto.
