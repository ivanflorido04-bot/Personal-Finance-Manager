import { capsuleDisplacementMap } from '@/lib/liquidGlass'

const pixel = (data: Uint8ClampedArray, width: number, x: number, y: number) => {
  const i = (y * width + x) * 4
  return { r: data[i] ?? 0, g: data[i + 1] ?? 0 }
}

describe('capsuleDisplacementMap', () => {
  const W = 200
  const H = 36
  const map = capsuleDisplacementMap(W, H)

  it('genera un píxel RGBA opaco por cada punto', () => {
    expect(map).toHaveLength(W * H * 4)
    expect(map[3]).toBe(255)
  })

  it('el centro es plano: no desplaza el fondo (el texto queda nítido)', () => {
    expect(pixel(map, W, 100, 18)).toEqual({ r: 128, g: 128 })
    expect(pixel(map, W, 60, 18)).toEqual({ r: 128, g: 128 })
  })

  it('el bisel curva el fondo tomándolo del interior, más cuanto más cerca del canto', () => {
    // Borde superior: toma el fondo de más abajo (G > 128).
    const top = pixel(map, W, 100, 1)
    const nearTop = pixel(map, W, 100, 6)
    expect(top.r).toBe(128)
    expect(top.g).toBeGreaterThan(nearTop.g)
    expect(nearTop.g).toBeGreaterThan(128)
    // Borde inferior: de más arriba (G < 128).
    expect(pixel(map, W, 100, H - 2).g).toBeLessThan(128)
    // Extremos: hacia el centro de la cápsula.
    expect(pixel(map, W, W - 2, 18).r).toBeLessThan(128)
    expect(pixel(map, W, 1, 18).r).toBeGreaterThan(128)
  })
})
