import { useEffect, useRef, type RefObject } from 'react'

export function useDialog(ref: RefObject<HTMLDialogElement | null>, open: boolean) {
  const trigger = useRef<HTMLElement | null>(null)
  const unlock = useRef<(() => void) | null>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) {
      trigger.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
      dialog.showModal()
      const overflow = document.body.style.overflow
      document.body.style.overflow = 'hidden'
      unlock.current = () => { document.body.style.overflow = overflow }
    }
    if (!open && dialog.open) {
      // Keep the dialog modal until the exit transition finishes.
      const timeout = window.setTimeout(() => {
        dialog.close()
        unlock.current?.()
        unlock.current = null
        if (trigger.current?.isConnected && !dialog.dataset.navigated) trigger.current.focus()
        else document.getElementById('main-content')?.focus({ preventScroll: true })
        delete dialog.dataset.navigated
      }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 200)
      return () => window.clearTimeout(timeout)
    }
  }, [open, ref])

  useEffect(() => {
    const dialog = ref.current
    return () => {
      dialog?.close()
      unlock.current?.()
      unlock.current = null
    }
  }, [ref])
}
