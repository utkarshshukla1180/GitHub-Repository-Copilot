import { Check } from 'lucide-react'
import type { IndexStage } from '@/types/Repository'
import { cn } from '@/lib/utils'

const STAGES: { key: IndexStage; label: string }[] = [
  { key: 'cloning', label: 'Clone repository' },
  { key: 'reading', label: 'Read source files' },
  { key: 'chunking', label: 'Split code into chunks' },
  { key: 'embedding', label: 'Generate embeddings' },
  { key: 'storing', label: 'Store the index' },
]

/** Indexing is a real sequence, so it is drawn as a connected pipeline. */
export function LoadingScreen({ stage }: { stage: IndexStage }) {
  const currentIndex = stage === 'ready' ? STAGES.length : STAGES.findIndex((s) => s.key === stage)

  return (
    <div className="w-full animate-fade-in" role="status" aria-live="polite">
      <p className="mb-4 text-[13px] text-fg-subtle">
        Large repositories can take a few minutes. You can keep this tab open in the background.
      </p>
      <ol className="flex flex-col">
        {STAGES.map((s, i) => {
          const done = currentIndex > i
          const active = i === currentIndex
          const last = i === STAGES.length - 1
          return (
            <li key={s.key} className="relative flex gap-3 pb-4 last:pb-0">
              {!last && (
                <span
                  aria-hidden
                  className={cn(
                    'absolute left-[9px] top-6 h-[calc(100%-1.25rem)] w-px',
                    done ? 'bg-accent-fg/50' : 'bg-line-strong'
                  )}
                />
              )}
              <span
                className={cn(
                  'relative mt-0.5 flex h-[19px] w-[19px] shrink-0 items-center justify-center rounded-full border',
                  done && 'border-accent-fg bg-accent-fg text-canvas',
                  active && 'border-accent-fg',
                  !done && !active && 'border-line-strong'
                )}
              >
                {done ? (
                  <Check className="h-3 w-3" strokeWidth={3} />
                ) : active ? (
                  <span className="h-1.5 w-1.5 animate-pulse-dot rounded-full bg-accent-fg" />
                ) : null}
              </span>
              <span
                className={cn(
                  'text-sm leading-6',
                  done && 'text-fg-muted',
                  active && 'font-medium text-fg',
                  !done && !active && 'text-fg-subtle'
                )}
              >
                {s.label}
                {active && <span className="sr-only"> (in progress)</span>}
              </span>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
