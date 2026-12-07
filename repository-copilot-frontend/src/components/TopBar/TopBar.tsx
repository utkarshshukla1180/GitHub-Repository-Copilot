import { ExternalLink, PanelRightClose, PanelRightOpen } from 'lucide-react'
import { ModelSelector } from '@/components/ModelSelector/ModelSelector'
import { Tooltip } from '@/components/ui/Tooltip'
import { IconButton } from '@/components/ui/Button'
import { useAppState } from '@/lib/store'
import type { Session } from '@/types/Session'

function ownerFromUrl(url: string): string | null {
  const match = url.match(/github\.com\/([\w.-]+)\//i)
  return match ? match[1] : null
}

// `thinking` is kept in the signature for callers; the streaming caret in the
// answer itself already shows that work is in progress.
export function TopBar({ session }: { session: Session | null; thinking?: boolean }) {
  const { rightPanelOpen, setRightPanelOpen } = useAppState()
  const owner = session ? ownerFromUrl(session.url) : null

  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b bg-canvas pl-5 pr-3">
      <div className="flex min-w-0 items-center gap-2">
        {session ? (
          <>
            <h1 className="min-w-0 truncate font-mono text-sm text-fg">
              {owner && <span className="text-fg-subtle">{owner}/</span>}
              {session.repo_name}
            </h1>
            <Tooltip content="Open on GitHub" side="bottom">
              <a
                href={session.url}
                target="_blank"
                rel="noreferrer"
                aria-label="Open repository on GitHub"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-fg-subtle hover:bg-raised hover:text-fg"
              >
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </Tooltip>
          </>
        ) : (
          <span className="text-sm text-fg-subtle">No repository selected</span>
        )}
      </div>

      <div className="flex items-center gap-1">
        <ModelSelector />
        <Tooltip
          content={rightPanelOpen ? 'Hide repository details' : 'Show repository details'}
          side="bottom"
        >
          <IconButton
            onClick={() => setRightPanelOpen(!rightPanelOpen)}
            aria-label={rightPanelOpen ? 'Hide repository details' : 'Show repository details'}
            aria-pressed={rightPanelOpen}
            className="hidden xl:flex"
          >
            {rightPanelOpen ? (
              <PanelRightClose className="h-4 w-4" />
            ) : (
              <PanelRightOpen className="h-4 w-4" />
            )}
          </IconButton>
        </Tooltip>
      </div>
    </header>
  )
}
