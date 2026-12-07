import * as DialogPrimitive from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'

export const Dialog = DialogPrimitive.Root
export const DialogTrigger = DialogPrimitive.Trigger

export function DialogContent({
  className,
  children,
  title,
  placement = 'center',
}: {
  className?: string
  children: React.ReactNode
  title: string
  /** 'sidebar' opens it beside the sidebar, lined up with the sidebar's footer. */
  placement?: 'center' | 'sidebar'
}) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay
        className={cn(
          'fixed inset-0 z-50 animate-fade-in',
          placement === 'sidebar' ? 'bg-black/40' : 'bg-black/70'
        )}
      />
      <DialogPrimitive.Content
        aria-describedby={undefined}
        className={cn(
          'fixed z-50 rounded-xl bg-surface p-6 shadow-pop animate-pop-in focus:outline-none',
          placement === 'center' &&
            'left-1/2 top-1/2 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2',
          // --sidebar-w is published by the Sidebar, so this tracks its
          // current (resizable) width.
          placement === 'sidebar' &&
            'bottom-3 left-[calc(var(--sidebar-w,0px)+0.75rem)] w-[min(28rem,calc(100vw-var(--sidebar-w,0px)-1.5rem))]',
          className
        )}
      >
        <div className="mb-5 flex items-center justify-between">
          <DialogPrimitive.Title className="text-base font-semibold text-fg">
            {title}
          </DialogPrimitive.Title>
          <DialogPrimitive.Close
            aria-label="Close"
            className="-mr-1.5 flex h-8 w-8 items-center justify-center rounded-md text-fg-subtle hover:bg-raised hover:text-fg"
          >
            <X className="h-4 w-4" />
          </DialogPrimitive.Close>
        </div>
        {children}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  )
}
