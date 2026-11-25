import { useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { useDialog } from '../../hooks/useDialog'
import { Button } from './Button'

interface ModalProps {
  id: string
  title: string
  open: boolean
  onClose: () => void
  children: ReactNode
  drawer?: boolean
  navigated?: boolean
}

export function Modal({ id, title, open, onClose, children, drawer, navigated }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null)
  useDialog(ref, open)
  return <dialog ref={ref} id={id} className={`modal ${drawer ? 'modal-drawer' : 'modal-centered'}`} data-visible={open} data-navigated={navigated ? 'true' : undefined}
    aria-labelledby={`${id}-title`} onCancel={event => { event.preventDefault(); onClose() }}
    onClick={event => { if (event.target === event.currentTarget) onClose() }}
    onKeyDown={event => {
      if (event.key !== 'Tab') return
      const controls = [...event.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), [tabindex="0"]')]
        .filter(control => control.getClientRects().length > 0)
      const first = controls[0]
      const last = controls.at(-1)
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last?.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first?.focus()
      }
    }}>
    <div className="modal-inner">
      <div className="modal-heading"><h2 id={`${id}-title`}>{title}</h2><Button variant="icon" autoFocus aria-label={`Close ${title.toLowerCase()}`} onClick={onClose}><X size={22} /></Button></div>
      {drawer ? children : <div className="modal-body">{children}</div>}
    </div>
  </dialog>
}
