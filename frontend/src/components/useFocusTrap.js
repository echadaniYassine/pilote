import { useEffect, useRef } from 'react'

const FOCUSABLE =
  'a[href], area[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/** Trap Tab inside `ref`, close on Escape, restore focus on unmount. */
export default function useFocusTrap(ref, { active = true, onEscape, initialFocus } = {}) {
  const escapeRef = useRef(onEscape)
  useEffect(() => {
    escapeRef.current = onEscape
  }, [onEscape])

  useEffect(() => {
    if (!active) return undefined
    const node = ref.current
    const previous = document.activeElement
    const focusables = () => Array.from(node?.querySelectorAll(FOCUSABLE) ?? []).filter((el) => !el.hasAttribute('data-focus-skip'))
    const first = initialFocus?.current ?? node?.querySelector('[data-autofocus]') ?? focusables()[0] ?? node
    first?.focus?.()

    function onKey(e) {
      if (e.key === 'Escape') {
        e.stopPropagation()
        escapeRef.current?.()
        return
      }
      if (e.key !== 'Tab' || !node) return
      const list = focusables()
      if (!list.length) {
        e.preventDefault()
        return
      }
      const firstEl = list[0]
      const lastEl = list[list.length - 1]
      if (e.shiftKey && document.activeElement === firstEl) {
        e.preventDefault()
        lastEl.focus()
      } else if (!e.shiftKey && document.activeElement === lastEl) {
        e.preventDefault()
        firstEl.focus()
      }
    }
    node?.addEventListener('keydown', onKey)
    return () => {
      node?.removeEventListener('keydown', onKey)
      if (previous && typeof previous.focus === 'function' && document.contains(previous)) previous.focus()
    }
  }, [active, ref, initialFocus])
}

