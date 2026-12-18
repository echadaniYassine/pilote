import { useEffect, useRef } from 'react'

/** Close a popover on outside click or Escape (focus goes back to the trigger). */
export default function useDismiss({ open, onClose, containerRef, triggerRef }) {
  const closeRef = useRef(onClose)
  useEffect(() => {
    closeRef.current = onClose
  }, [onClose])
  useEffect(() => {
    if (!open) return undefined
    function onPointer(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) closeRef.current()
    }
    function onKey(e) {
      if (e.key === 'Escape') {
        closeRef.current()
        triggerRef?.current?.focus()
      }
    }
    document.addEventListener('mousedown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open, containerRef, triggerRef])
}
