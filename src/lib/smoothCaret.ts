/**
 * Cursor de escritura personalizado con parpadeo por fundido de opacidad.
 *
 * El caret nativo no se puede animar (su parpadeo lo controla el navegador),
 * así que mientras un campo de texto tiene el foco:
 *  1. se oculta el caret nativo (atributo `data-smooth-caret` → caret-color transparente);
 *  2. se mide la posición real del cursor con un "espejo" invisible que copia
 *     la tipografía, el tamaño y el relleno del campo (y todo su texto, para
 *     que el ajuste de líneas y la alineación sean idénticos);
 *  3. se dibuja una barra fina en esa posición, con `position: fixed`, y se
 *     recoloca en cada fotograma (sigue el scroll, las hojas animadas, el teclado
 *     virtual…).
 *
 * El parpadeo usa la Web Animations API: así cada cambio (escribir, mover el
 * cursor, enfocar) parte de la opacidad actual y nunca hay saltos bruscos.
 *
 * Funciona igual con ratón, teclado y pantallas táctiles, y también durante la
 * composición de caracteres (IME, teclas muertas, teclados de Android).
 * Con una selección activa no se dibuja nada y se devuelve el color al caret
 * nativo, para que la selección y sus asas (iOS/Android) se vean como siempre.
 */

const ACTIVE_ATTR = 'data-smooth-caret'
/** Tras escribir o mover el cursor, se queda fijo este tiempo antes de volver a parpadear. */
const STEADY_MS = 600
/** Duración de un ciclo completo de parpadeo. */
const BLINK_MS = 1500
/** Fundido de entrada al aparecer o al reactivarse (desde opacidad 0). */
const FADE_IN_MS = 180
const CARET_WIDTH = 2

const EASE_IN_OUT = 'cubic-bezier(0.45, 0, 0.55, 1)'
/**
 * Visible el 40 % del ciclo, se desvanece en ~330 ms, permanece oculto un
 * instante y reaparece con otro fundido. Cada tramo con curva de entrada y salida.
 */
const BLINK_KEYFRAMES: Keyframe[] = [
  { offset: 0, opacity: 1, easing: EASE_IN_OUT },
  { offset: 0.4, opacity: 1, easing: EASE_IN_OUT },
  { offset: 0.62, opacity: 0, easing: EASE_IN_OUT },
  { offset: 0.78, opacity: 0, easing: EASE_IN_OUT },
  { offset: 1, opacity: 1 },
]

const TEXT_INPUT_TYPES = new Set(['text', 'search', 'url', 'tel'])

/** Propiedades que afectan a cómo se coloca el texto y que copia el espejo. */
const MIRRORED_PROPERTIES = [
  'direction',
  'box-sizing',
  'width',
  'padding-top',
  'padding-right',
  'padding-bottom',
  'padding-left',
  'border-top-width',
  'border-right-width',
  'border-bottom-width',
  'border-left-width',
  'border-top-style',
  'border-right-style',
  'border-bottom-style',
  'border-left-style',
  'font-family',
  'font-size',
  'font-style',
  'font-variant',
  'font-weight',
  'font-stretch',
  'font-kerning',
  'font-feature-settings',
  'font-variation-settings',
  'font-variant-numeric',
  'font-optical-sizing',
  'line-height',
  'letter-spacing',
  'word-spacing',
  'text-align',
  'text-indent',
  'text-transform',
  'text-rendering',
  'tab-size',
] as const

type TextField = HTMLInputElement | HTMLTextAreaElement

export function isSmoothCaretField(el: Element | null): el is TextField {
  if (el instanceof HTMLTextAreaElement) return !el.readOnly && !el.disabled
  if (el instanceof HTMLInputElement) {
    return TEXT_INPUT_TYPES.has(el.type) && !el.readOnly && !el.disabled
  }
  return false
}

interface CaretMetrics {
  /** Posición respecto a la esquina del borde del campo, sin contar su scroll. */
  x: number
  y: number
  height: number
}

/** Mide dónde cae el carácter `index` dentro del campo, con un espejo invisible. */
export function measureCaret(field: TextField, index: number): CaretMetrics {
  const style = getComputedStyle(field)
  const isInput = field instanceof HTMLInputElement
  const fontSize = parseFloat(style.fontSize) || 16
  const lineHeight = parseFloat(style.lineHeight) || fontSize * 1.2
  const height = Math.round(Math.min(lineHeight, fontSize * 1.25))

  const mirror = document.createElement('div')
  const m = mirror.style
  for (const property of MIRRORED_PROPERTIES) {
    m.setProperty(property, style.getPropertyValue(property))
  }
  m.position = 'absolute'
  m.top = '0'
  m.left = '-9999px'
  m.visibility = 'hidden'
  m.pointerEvents = 'none'
  m.whiteSpace = isInput ? 'pre' : 'pre-wrap'
  m.overflowWrap = isInput ? 'normal' : 'break-word'
  // Si la textarea tiene barra de desplazamiento, el texto dispone de menos ancho.
  m.overflowY = !isInput && field.scrollHeight > field.clientHeight ? 'scroll' : 'hidden'
  m.overflowX = 'hidden'

  mirror.textContent = field.value.slice(0, index)
  const marker = document.createElement('span')
  // El resto del texto también cuenta (p. ej. en campos centrados); si no hay, un espacio sin ancho.
  marker.textContent = field.value.slice(index) || '​'
  mirror.appendChild(marker)
  document.body.appendChild(mirror)

  const borderLeft = parseFloat(style.borderLeftWidth) || 0
  const borderTop = parseFloat(style.borderTopWidth) || 0
  const x = borderLeft + marker.offsetLeft
  let y: number
  if (isInput) {
    // Los inputs centran su única línea en vertical dentro de la caja de contenido.
    const paddingTop = parseFloat(style.paddingTop) || 0
    const paddingBottom = parseFloat(style.paddingBottom) || 0
    const contentHeight = field.clientHeight - paddingTop - paddingBottom
    y = borderTop + paddingTop + contentHeight / 2 - height / 2
  } else {
    y = borderTop + marker.offsetTop + (lineHeight - height) / 2
  }
  mirror.remove()

  return { x, y, height }
}

/** Contenedores con overflow que pueden recortar el campo (p. ej. el cuerpo de una hoja). */
function clippingAncestors(field: Element) {
  const result: Element[] = []
  for (let el = field.parentElement; el && el !== document.body; el = el.parentElement) {
    const { overflowX, overflowY } = getComputedStyle(el)
    if (overflowX !== 'visible' || overflowY !== 'visible') result.push(el)
  }
  return result
}

function canUseCustomCaret() {
  return (
    typeof requestAnimationFrame === 'function' &&
    typeof CSS !== 'undefined' &&
    typeof CSS.supports === 'function' &&
    CSS.supports('caret-color', 'transparent')
  )
}

/** Redondea a píxeles físicos para que la barra se vea nítida (sin bordes borrosos). */
function snap(value: number) {
  const dpr = window.devicePixelRatio || 1
  return Math.round(value * dpr) / dpr
}

/** Activa el cursor personalizado en toda la página. Devuelve la función para desactivarlo. */
export function startSmoothCaret(): () => void {
  if (!canUseCustomCaret()) return () => undefined

  const caret = document.createElement('div')
  caret.className = 'smooth-caret'
  caret.setAttribute('aria-hidden', 'true')
  caret.style.width = `${CARET_WIDTH}px`
  document.body.appendChild(caret)

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  const canAnimate = typeof caret.animate === 'function'

  let field: TextField | null = null
  let ancestors: Element[] = []
  let frame = 0
  let visible = false
  let animation: Animation | null = null
  let blinkTimer: ReturnType<typeof setTimeout> | undefined
  let metrics: CaretMetrics | null = null
  let lastKey = ''
  let lastCaretKey = ''

  const play = (keyframes: Keyframe[], options: KeyframeAnimationOptions) => {
    animation?.cancel()
    animation = caret.animate(keyframes, options)
  }

  const startBlink = () => {
    play(BLINK_KEYFRAMES, { duration: BLINK_MS, iterations: Infinity })
  }

  /**
   * Lleva el cursor a opacidad completa desde donde esté (sin saltos), lo deja
   * fijo mientras haya actividad y después reanuda el parpadeo desde "visible".
   */
  const wake = (from: number) => {
    clearTimeout(blinkTimer)
    if (!canAnimate) return
    play([{ opacity: from }, { opacity: 1 }], {
      duration: Math.round((1 - from) * FADE_IN_MS),
      easing: 'cubic-bezier(0.25, 0.1, 0.25, 1)',
      fill: 'forwards',
    })
    if (!reducedMotion.matches) blinkTimer = setTimeout(startBlink, STEADY_MS)
  }

  const currentOpacity = () => {
    const value = parseFloat(getComputedStyle(caret).opacity)
    return Number.isFinite(value) ? value : 1
  }

  const hide = () => {
    if (!visible) return
    visible = false
    clearTimeout(blinkTimer)
    animation?.cancel()
    animation = null
    caret.style.display = 'none'
  }

  const release = () => {
    cancelAnimationFrame(frame)
    frame = 0
    field?.removeAttribute(ACTIVE_ATTR)
    field = null
    ancestors = []
    metrics = null
    lastKey = ''
    lastCaretKey = ''
    hide()
  }

  const tick = () => {
    frame = requestAnimationFrame(tick)
    const el = field
    if (!el || document.activeElement !== el || !el.isConnected) {
      release()
      return
    }

    const start = el.selectionStart
    const end = el.selectionEnd
    // Sin posición fiable, o con texto seleccionado: caret y selección nativos.
    if (start === null || end === null || start !== end) {
      el.removeAttribute(ACTIVE_ATTR)
      hide()
      return
    }
    el.setAttribute(ACTIVE_ATTR, '')

    if (!document.hasFocus()) {
      hide()
      return
    }

    const rect = el.getBoundingClientRect()
    const key = `${el.value}\u0000${start}\u0000${rect.width}\u0000${rect.height}`
    let moved = false
    if (key !== lastKey || !metrics) {
      metrics = measureCaret(el, start)
      const caretKey = `${el.value}\u0000${start}`
      moved = lastCaretKey !== '' && caretKey !== lastCaretKey
      lastCaretKey = caretKey
      lastKey = key
    }

    const left = rect.left + metrics.x - el.scrollLeft
    const top = rect.top + metrics.y - el.scrollTop

    // Oculto si el punto de escritura queda fuera del campo o de su contenedor visible.
    let clipLeft = rect.left + el.clientLeft
    let clipRight = clipLeft + el.clientWidth
    let clipTop = rect.top + el.clientTop
    let clipBottom = clipTop + el.clientHeight
    for (const ancestor of ancestors) {
      const r = ancestor.getBoundingClientRect()
      clipLeft = Math.max(clipLeft, r.left)
      clipRight = Math.min(clipRight, r.right)
      clipTop = Math.max(clipTop, r.top)
      clipBottom = Math.min(clipBottom, r.bottom)
    }
    const centerY = top + metrics.height / 2
    if (
      rect.width === 0 ||
      left < clipLeft - 1 ||
      left > clipRight + 1 ||
      centerY < clipTop ||
      centerY > clipBottom
    ) {
      hide()
      return
    }

    caret.style.height = `${metrics.height}px`
    caret.style.transform = `translate3d(${snap(left - CARET_WIDTH / 2)}px, ${snap(top)}px, 0)`
    if (!visible) {
      visible = true
      caret.style.display = 'block'
      wake(0)
    } else if (moved) {
      wake(currentOpacity())
    }
  }

  const attach = (el: Element | null) => {
    if (el === field) return
    release()
    if (!isSmoothCaretField(el)) return
    field = el
    ancestors = clippingAncestors(el)
    frame = requestAnimationFrame(tick)
  }

  const onFocusIn = (event: FocusEvent) => {
    attach(event.target instanceof Element ? event.target : null)
  }
  const onFocusOut = () => {
    // El foco puede saltar a otro campo: se revisa cuando termine de moverse.
    queueMicrotask(() => {
      attach(document.activeElement)
    })
  }
  const remeasure = () => {
    lastKey = ''
  }

  document.addEventListener('focusin', onFocusIn)
  document.addEventListener('focusout', onFocusOut)
  window.addEventListener('resize', remeasure)
  // Al terminar de cargar la fuente cambia el ancho del texto: hay que volver a medir.
  // (`document.fonts` no existe en algunos entornos, p. ej. jsdom.)
  const fonts = document.fonts as FontFaceSet | undefined
  fonts?.addEventListener('loadingdone', remeasure)
  attach(document.activeElement)

  return () => {
    release()
    document.removeEventListener('focusin', onFocusIn)
    document.removeEventListener('focusout', onFocusOut)
    window.removeEventListener('resize', remeasure)
    fonts?.removeEventListener('loadingdone', remeasure)
    caret.remove()
  }
}
