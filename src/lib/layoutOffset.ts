/**
 * Posición de `el` dentro de `ancestor` según el layout, sin contar transformaciones
 * (p. ej. la animación de entrada de cada elemento). Se suma la cadena de offsetParent
 * porque los contenedores transformados también actúan como tal.
 */
export function layoutOffset(el: HTMLElement, ancestor: HTMLElement) {
  let x = 0
  let y = 0
  let node: HTMLElement = el
  while (node !== ancestor) {
    x += node.offsetLeft
    y += node.offsetTop
    const parent: Element | null = node.offsetParent
    if (!(parent instanceof HTMLElement) || !ancestor.contains(parent)) {
      // El ancestro no está en la cadena: se usa la diferencia de cajas como respaldo.
      const a = ancestor.getBoundingClientRect()
      const b = el.getBoundingClientRect()
      return { x: b.left - a.left, y: b.top - a.top }
    }
    if (parent !== ancestor) {
      x += parent.clientLeft
      y += parent.clientTop
    }
    node = parent
  }
  return { x, y }
}
