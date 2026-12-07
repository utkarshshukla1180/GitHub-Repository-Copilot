import { useRef, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/utils'

interface RepositoryInputProps {
  onSubmit: (url: string) => void
  disabled: boolean
  errorMessage?: string | null
}

/**
 * Accepts either "owner/repo" or a full URL pasted from the browser, and
 * always hands the caller a canonical https://github.com/owner/repo URL.
 */
function toGithubUrl(raw: string): string {
  const value = raw.trim().replace(/\.git$/, '').replace(/\/+$/, '')
  const path = value.replace(/^(https?:\/\/)?(www\.)?github\.com\//i, '')
  return `https://github.com/${path}`
}

export function RepositoryInput({ onSubmit, disabled, errorMessage }: RepositoryInputProps) {
  const [value, setValue] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!value.trim() || disabled) return
    onSubmit(toGithubUrl(value))
  }

  // Pasting a full URL drops the redundant host so the field reads cleanly
  // next to its fixed github.com/ prefix.
  const handleChange = (next: string) => {
    setValue(next.replace(/^(https?:\/\/)?(www\.)?github\.com\//i, ''))
  }

  return (
    <form onSubmit={handleSubmit} className="w-full">
      <label htmlFor="repo-path" className="sr-only">
        GitHub repository, as owner/name
      </label>
      <div
        className={cn(
          'flex flex-col gap-1.5 rounded-lg border bg-surface p-1.5 transition-colors focus-within:border-accent-fg focus-within:ring-4 focus-within:ring-accent-fg/10 sm:flex-row sm:items-center',
          errorMessage ? 'border-err/60' : 'border-accent/50 hover:border-accent'
        )}
      >
        <div
          className="flex min-w-0 flex-1 cursor-text items-center pl-2.5 font-mono text-sm"
          onClick={() => inputRef.current?.focus()}
        >
          <span className="shrink-0 select-none text-accent-fg">github.com/</span>
          <input
            ref={inputRef}
            id="repo-path"
            value={value}
            onChange={(e) => handleChange(e.target.value)}
            disabled={disabled}
            placeholder="owner/repo"
            autoFocus
            spellCheck={false}
            autoCorrect="off"
            autoCapitalize="off"
            autoComplete="off"
            aria-invalid={!!errorMessage}
            aria-describedby={errorMessage ? 'repo-error' : undefined}
            className="h-9 w-full min-w-0 flex-1 bg-transparent text-fg placeholder:text-fg-subtle/70 focus:outline-none disabled:opacity-50"
          />
        </div>
        <Button type="submit" size="md" disabled={disabled || !value.trim()}
          className="shrink-0 disabled:bg-accent/25 disabled:text-accent-fg/70 disabled:opacity-100"
        >
          {disabled ? 'Indexing…' : 'Index repository'}
        </Button>
      </div>

      {errorMessage && (
        <p id="repo-error" role="alert" className="mt-2.5 text-[13px] text-err">
          {errorMessage}
        </p>
      )}
    </form>
  )
}
