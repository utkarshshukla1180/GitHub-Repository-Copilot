import * as SelectPrimitive from '@radix-ui/react-select'
import { Check, ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'

export const Select = SelectPrimitive.Root
export const SelectValue = SelectPrimitive.Value

export function SelectTrigger({
  className,
  children,
  'aria-label': ariaLabel,
}: {
  className?: string
  children: React.ReactNode
  'aria-label'?: string
}) {
  return (
    <SelectPrimitive.Trigger
      aria-label={ariaLabel}
      className={cn(
        'flex h-8 shrink-0 items-center justify-between gap-1.5 whitespace-nowrap rounded-md px-2.5 text-[13px] text-fg-muted transition-colors hover:bg-raised hover:text-fg data-[state=open]:bg-raised data-[state=open]:text-fg',
        className
      )}
    >
      {children}
      <SelectPrimitive.Icon>
        <ChevronDown className="h-3.5 w-3.5 opacity-70" />
      </SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
  )
}

export function SelectContent({ children }: { children: React.ReactNode }) {
  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Content
        position="popper"
        sideOffset={6}
        align="end"
        className="z-50 min-w-[12rem] overflow-hidden rounded-lg bg-raised p-1 shadow-pop animate-pop-in"
      >
        <SelectPrimitive.Viewport>{children}</SelectPrimitive.Viewport>
      </SelectPrimitive.Content>
    </SelectPrimitive.Portal>
  )
}

export function SelectItem({
  value,
  children,
  disabled,
}: {
  value: string
  children: React.ReactNode
  disabled?: boolean
}) {
  return (
    <SelectPrimitive.Item
      value={value}
      disabled={disabled}
      className="relative flex cursor-default select-none items-center justify-between gap-3 rounded-md py-1.5 pl-2.5 pr-2 text-[13px] text-fg outline-none data-[disabled]:cursor-not-allowed data-[highlighted]:bg-line-strong/60 data-[disabled]:text-fg-subtle"
    >
      <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
      <SelectPrimitive.ItemIndicator>
        <Check className="h-3.5 w-3.5 text-accent-fg" />
      </SelectPrimitive.ItemIndicator>
    </SelectPrimitive.Item>
  )
}
