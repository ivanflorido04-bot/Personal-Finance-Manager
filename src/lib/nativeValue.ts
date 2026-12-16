/**
 * Puente entre un control propio (calendario, desplegable) y el `<input>`/`<select>`
 * nativo que conserva el valor real del campo.
 *
 * El elemento nativo sigue siendo la fuente de verdad: react-hook-form lo registra
 * con `register()`, lo lee al enviar y le escribe los valores por defecto o los de
 * `setValue()`/`reset()`. Así se mantienen intactas la validación y la lógica.
 */

import { type Ref } from 'react'

type NativeField = HTMLInputElement | HTMLSelectElement

/** Asigna un elemento a una ref de React (de función o de objeto). */
export function assignRef<T>(ref: Ref<T> | undefined, value: T | null) {
  if (typeof ref === 'function') ref(value)
  else if (ref) ref.current = value
}

function prototypeOf(el: NativeField) {
  return el instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype
}

/**
 * Cambia el valor como si lo hubiera hecho el usuario: React (y por tanto
 * react-hook-form) recibe su `onChange` con el valor nuevo.
 */
export function setNativeValue(el: NativeField, value: string) {
  // El setter del prototipo evita el atajo interno de React que ignoraría el cambio.
  Object.getOwnPropertyDescriptor(prototypeOf(el), 'value')?.set?.call(el, value)
  el.dispatchEvent(new Event('input', { bubbles: true }))
  el.dispatchEvent(new Event('change', { bubbles: true }))
}

/**
 * Avisa cada vez que cambia el valor del elemento, también cuando se asigna por
 * código (`el.value = …`, que es lo que hacen React y react-hook-form) y no hay evento.
 * Devuelve la función para dejar de observar.
 */
export function observeNativeValue(el: NativeField, onValue: (value: string) => void) {
  const own = Object.getOwnPropertyDescriptor(el, 'value')
  const base = own ?? Object.getOwnPropertyDescriptor(prototypeOf(el), 'value')
  const notify = () => {
    onValue(el.value)
  }

  if (base?.get && base.set) {
    const descriptor = base
    Object.defineProperty(el, 'value', {
      configurable: true,
      enumerable: descriptor.enumerable ?? false,
      get() {
        return descriptor.get?.call(this) as string
      },
      set(next: string) {
        descriptor.set?.call(this, next)
        notify()
      },
    })
  }
  el.addEventListener('input', notify)
  el.addEventListener('change', notify)
  notify()

  return () => {
    el.removeEventListener('input', notify)
    el.removeEventListener('change', notify)
    // Se deja como estaba (la propiedad propia de React, si existía).
    if (own) Object.defineProperty(el, 'value', own)
    else Reflect.deleteProperty(el, 'value')
  }
}
