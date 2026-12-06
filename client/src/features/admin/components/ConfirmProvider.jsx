import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react'
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogPopup,
  AlertDialogTitle,
} from '@/components/coss/alert-dialog'
import { Button } from '@/components/coss/button'

const ConfirmContext = createContext(null)

export function ConfirmProvider({ children }) {
  const [request, setRequest] = useState(null)
  const resolver = useRef(null)

  const confirm = useCallback((options) => new Promise((resolve) => {
    resolver.current = resolve
    setRequest(options)
  }), [])

  function settle(answer) {
    resolver.current?.(answer)
    resolver.current = null
    setRequest(null)
  }

  const value = useMemo(() => ({ confirm }), [confirm])

  return (
    <ConfirmContext.Provider value={value}>
      {children}
      <AlertDialog onOpenChange={(open) => { if (!open) settle(false) }} open={Boolean(request)}>
        <AlertDialogPopup>
          <AlertDialogHeader>
            <AlertDialogTitle>{request?.title}</AlertDialogTitle>
            {request?.description && <AlertDialogDescription>{request.description}</AlertDialogDescription>}
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogClose render={<Button variant="ghost" />}>{request?.cancelLabel ?? 'Mégse'}</AlertDialogClose>
            <Button onClick={() => settle(true)} variant={request?.destructive ? 'destructive' : 'default'}>
              {request?.confirmLabel ?? 'Megerősítés'}
            </Button>
          </AlertDialogFooter>
        </AlertDialogPopup>
      </AlertDialog>
    </ConfirmContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useConfirm() {
  const context = useContext(ConfirmContext)
  if (!context) throw new Error('A useConfirm csak ConfirmProvider alatt használható.')
  return context.confirm
}
