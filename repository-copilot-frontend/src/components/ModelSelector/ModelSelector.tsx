import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/Select'
import { MODEL_OPTIONS } from '@/types/Chat'
import { useAppState } from '@/lib/store'
import { cn } from '@/lib/utils'

export function ModelSelector({ className }: { className?: string }) {
  const { model, setModel } = useAppState()

  return (
    <Select value={model} onValueChange={setModel}>
      <SelectTrigger aria-label="Model" className={cn(className)}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {MODEL_OPTIONS.map((option) => (
          <SelectItem key={option.id} value={option.id} disabled={!option.available}>
            <span className="flex items-center gap-2">
              {option.label}
              {!option.available && <span className="text-xs text-fg-subtle">Coming soon</span>}
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
