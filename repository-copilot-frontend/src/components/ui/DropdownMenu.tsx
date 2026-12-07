import * as DropdownPrimitive from '@radix-ui/react-dropdown-menu'
import { cn } from '@/lib/utils'

export const DropdownMenu = DropdownPrimitive.Root
export const DropdownMenuTrigger = DropdownPrimitive.Trigger

export function DropdownMenuContent({
  children,
  align = 'end',
  side = 'bottom',
}: {
  children: React.ReactNode
  align?: 'start' | 'center' | 'end'
  side?: 'top' | 'right' | 'bottom' | 'left'
}) {
  return (
    <DropdownPrimitive.Portal>
      <DropdownPrimitive.Content
        align={align}
        side={side}
        sideOffset={4}
        className="z-50 min-w-[11rem] rounded-lg bg-raised p-1 shadow-pop animate-pop-in"
      >
        {children}
      </DropdownPrimitive.Content>
    </DropdownPrimitive.Portal>
  )
}

export function DropdownMenuItem({
  children,
  onSelect,
  destructive,
}: {
  children: React.ReactNode
  onSelect: () => void
  destructive?: boolean
}) {
  return (
    <DropdownPrimitive.Item
      onSelect={onSelect}
      className={cn(
        'flex h-8 cursor-default select-none items-center gap-2.5 rounded-md px-2.5 text-[13px] outline-none',
        destructive
          ? 'text-err data-[highlighted]:bg-err/10'
          : 'text-fg data-[highlighted]:bg-line-strong/60'
      )}
    >
      {children}
    </DropdownPrimitive.Item>
  )
}
