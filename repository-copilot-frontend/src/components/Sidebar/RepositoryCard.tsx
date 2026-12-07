import { useState } from 'react'
import { ExternalLink, MoreHorizontal, Trash2 } from 'lucide-react'
import { Dialog, DialogContent } from '@/components/ui/Dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/DropdownMenu'
import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/utils'

interface RepositoryCardProps {
  name: string
  url: string
  active: boolean
  messageCount: number
  /** Show "owner/" before the name; the sidebar turns this on when it is wide. */
  showOwner: boolean
  onClick: () => void
  /** Resolves when the server has deleted it; rejects with a message to show. */
  onDelete: () => Promise<void>
}

/** Pulls "owner" out of a GitHub URL so the row can show owner/name. */
function ownerFromUrl(url: string): string | null {
  const match = url.match(/github\.com\/([\w.-]+)\//i)
  return match ? match[1] : null
}

export function RepositoryCard({
  name,
  url,
  active,
  messageCount,
  showOwner,
  onClick,
  onDelete,
}: RepositoryCardProps) {
  const owner = ownerFromUrl(url)
  const fullName = owner ? `${owner}/${name}` : name
  const [menuOpen, setMenuOpen] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const confirmDelete = async () => {
    setDeleting(true)
    setError(null)
    try {
      await onDelete()
      setConfirmOpen(false)
    } catch (e) {
      setError((e as Error).message || 'The repository could not be deleted. Try again.')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="group relative">
      <button
        onClick={onClick}
        aria-current={active ? 'page' : undefined}
        title={fullName}
        className={cn(
          'relative flex h-9 w-full items-center gap-2 rounded-md pl-3 pr-9 text-left font-mono text-[13px] transition-colors',
          active ? 'bg-raised text-fg' : 'text-fg-muted hover:bg-surface hover:text-fg',
          menuOpen && !active && 'bg-surface text-fg'
        )}
      >
        {active && (
          <span aria-hidden className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-accent-fg" />
        )}
        <span className="min-w-0 flex-1 truncate">
          {showOwner && owner && <span className="text-fg-subtle">{owner}/</span>}
          {name}
        </span>
      </button>

      {/* The message count and the menu button share the right edge: the
          count shows at rest, the button replaces it on hover or focus. */}
      {messageCount > 0 && (
        <span
          aria-hidden
          className={cn(
            'pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-2xs tabular-nums text-fg-subtle transition-opacity group-focus-within:opacity-0 group-hover:opacity-0',
            menuOpen && 'opacity-0'
          )}
        >
          {messageCount}
        </span>
      )}

      <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen} modal={false}>
        <DropdownMenuTrigger asChild>
          <button
            aria-label={`More actions for ${fullName}`}
            className={cn(
              'absolute right-1 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded text-fg-subtle opacity-0 transition-opacity hover:bg-line-strong/60 hover:text-fg focus-visible:opacity-100 group-hover:opacity-100',
              menuOpen && 'bg-line-strong/60 text-fg opacity-100'
            )}
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" side="right">
          <DropdownMenuItem onSelect={() => window.open(url, '_blank', 'noopener,noreferrer')}>
            <ExternalLink className="h-3.5 w-3.5 text-fg-subtle" />
            Open on GitHub
          </DropdownMenuItem>
          <DropdownMenuItem
            destructive
            onSelect={() => {
              setError(null)
              setConfirmOpen(true)
            }}
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={confirmOpen} onOpenChange={(v) => !deleting && setConfirmOpen(v)}>
        <DialogContent title="Delete this repository?">
          <p className="text-sm leading-relaxed text-fg-muted">
            <span className="font-mono text-fg">{fullName}</span> and its conversation will be
            removed from your list. This can’t be undone. To use it again later, you’ll need to add it
            again.
          </p>
          {error && (
            <p role="alert" className="mt-3 text-[13px] text-err">
              {error}
            </p>
          )}
          <div className="mt-6 flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setConfirmOpen(false)} disabled={deleting}>
              Cancel
            </Button>
            <Button
              onClick={confirmDelete}
              disabled={deleting}
              className="bg-err text-white hover:bg-err/90"
            >
              {deleting ? 'Deleting…' : 'Delete repository'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
