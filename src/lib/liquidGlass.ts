/**
 * Utilidades para el cristal líquido del indicador de la barra lateral.
 *
 * La refracción se consigue con un mapa de desplazamiento (feDisplacementMap):
 * cada píxel del mapa indica de dónde tomar el fondo. En el centro de la cápsula
 * el cristal es plano (no desplaza nada, el texto se lee nítido); en el bisel de
 * los bordes la "lente" curva el fondo, como el canto de una pieza de cristal.
 */

export interface DisplacementOptions {
  /** Radio de las esquinas; por defecto, una cápsula completa. */
  radius?: number
  /** Anchura del bisel curvo, en px. */
  bezel?: number
}

/** Valor neutro de un canal (sin desplazamiento). */
const NEUTRAL = 128

/**
 * Genera los píxeles RGBA del mapa de desplazamiento de una cápsula.
 * R codifica el desplazamiento horizontal y G el vertical (128 = ninguno).
 */
export function capsuleDisplacementMap(
  width: number,
  height: number,
  { radius = height / 2, bezel = Math.min(height * 0.3, 10) }: DisplacementOptions = {},
): Uint8ClampedArray {
  const w = Math.max(1, Math.round(width))
  const h = Math.max(1, Math.round(height))
  const r = Math.min(radius, w / 2, h / 2)
  const data = new Uint8ClampedArray(w * h * 4)
  const halfW = w / 2
  const halfH = h / 2

  for (let py = 0; py < h; py++) {
    for (let px = 0; px < w; px++) {
      const i = (py * w + px) * 4
      // Distancia con signo al borde de un rectángulo redondeado (negativa dentro).
      const lx = px + 0.5 - halfW
      const ly = py + 0.5 - halfH
      const qx = Math.abs(lx) - (halfW - r)
      const qy = Math.abs(ly) - (halfH - r)
      const ox = Math.max(qx, 0)
      const oy = Math.max(qy, 0)
      const outside = Math.hypot(ox, oy)
      const sdf = outside + Math.min(Math.max(qx, qy), 0) - r
      const depth = -sdf

      let dx = 0
      let dy = 0
      if (depth > 0 && depth < bezel) {
        // Normal hacia fuera: en las esquinas, radial; en los lados, perpendicular.
        let nx: number
        let ny: number
        if (qx > 0 && qy > 0) {
          nx = (ox / outside) * Math.sign(lx)
          ny = (oy / outside) * Math.sign(ly)
        } else if (qx > qy) {
          nx = Math.sign(lx)
          ny = 0
        } else {
          nx = 0
          ny = Math.sign(ly)
        }
        // Perfil convexo: casi nada al empezar el bisel, máximo en el canto.
        const t = 1 - depth / bezel
        // Los cantos largos (arriba y abajo) refractan menos que los extremos redondeados:
        // el texto que cruza el borde se curva sin llegar a cortarse.
        const strength = t * t * (3 - 2 * t) * t * (1 - 0.5 * Math.abs(ny))
        // Se toma el fondo desde el interior (nunca desde fuera de la cápsula, donde el
        // navegador no da píxeles): el canto comprime y curva lo que hay debajo.
        dx = -nx * strength
        dy = -ny * strength
      }

      data[i] = NEUTRAL + dx * 127
      data[i + 1] = NEUTRAL + dy * 127
      data[i + 2] = NEUTRAL
      data[i + 3] = 255
    }
  }
  return data
}

/** Convierte el mapa en una imagen PNG (data URL) para usarla en un `<feImage>`. */
export function capsuleDisplacementUrl(
  width: number,
  height: number,
  options?: DisplacementOptions,
): string | null {
  const w = Math.max(1, Math.round(width))
  const h = Math.max(1, Math.round(height))
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const context = canvas.getContext('2d')
  if (!context) return null
  const image = context.createImageData(w, h)
  image.data.set(capsuleDisplacementMap(w, h, options))
  context.putImageData(image, 0, 0)
  return canvas.toDataURL()
}

/**
 * Solo los navegadores basados en Chromium aplican filtros SVG en `backdrop-filter`.
 * El resto usa un cristal sin refracción (desenfoque y saturación).
 */
export function supportsBackdropRefraction(): boolean {
  if (typeof navigator === 'undefined') return false
  const brands = (navigator as Navigator & { userAgentData?: { brands: { brand: string }[] } })
    .userAgentData?.brands
  return Boolean(brands?.some(({ brand }) => brand === 'Chromium'))
}
