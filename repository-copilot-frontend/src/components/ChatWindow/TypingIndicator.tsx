export function TypingIndicator({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-2.5 text-sm text-fg-subtle" role="status" aria-live="polite">
      <span className="flex gap-1" aria-hidden>
        <span className="h-1.5 w-1.5 animate-pulse-dot rounded-full bg-accent-fg [animation-delay:-0.3s]" />
        <span className="h-1.5 w-1.5 animate-pulse-dot rounded-full bg-accent-fg [animation-delay:-0.15s]" />
        <span className="h-1.5 w-1.5 animate-pulse-dot rounded-full bg-accent-fg" />
      </span>
      {label}
    </div>
  )
}
