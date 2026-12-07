import { cn } from '@/lib/utils'

/** A branch that forks off and lands on a node: the repo being read. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={cn('h-5 w-5', className)}>
      <path
        d="M11 8v16M11 13c0 4 10 2 10 7"
        stroke="currentColor"
        strokeWidth="2.6"
        fill="none"
        strokeLinecap="round"
      />
      <circle cx="21" cy="21" r="3.2" fill="currentColor" />
    </svg>
  )
}
