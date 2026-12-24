import { useState } from 'react'
import { Check, Copy, Maximize2 } from 'lucide-react'
import type { Session } from '@/types/Session'
import { useAppState } from '@/lib/store'
import { cn } from '@/lib/utils'
import { Dialog, DialogContent } from '@/components/ui/Dialog'
import { IconButton } from '@/components/ui/Button'
import { Tooltip } from '@/components/ui/Tooltip'
import { RepoMap } from './RepoMap'

type Tab = 'details' | 'map'

function CopyValue({ value, display }: { value: string; display?: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      onClick={async () => {
        await navigator.clipboard.writeText(value)
        setCopied(true)
        setTimeout(() => setCopied(false), 1500)
      }}
      title={copied ? 'Copied' : 'Copy'}
      className="group -mx-1.5 flex w-[calc(100%+0.75rem)] items-start justify-between gap-2 rounded px-1.5 py-0.5 text-left font-mono text-[13px] text-fg hover:bg-surface"
    >
      <span className="min-w-0 break-all">{display ?? value}</span>
      <span className="mt-0.5 shrink-0 text-fg-subtle opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100">
        {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
      </span>
    </button>
  )
}

export function RepositoryInfoPanel({ session }: { session: Session | null }) {
  const { histories, model } = useAppState()
  const messageCount = session ? histories[session.id]?.length || 0 : 0
  const [tab, setTab] = useState<Tab>('details')
  const [mapExpanded, setMapExpanded] = useState(false)
  const showMap = tab === 'map' && !!session

  return (
    <aside
      aria-label="Repository details"
      className={cn(
        'hidden h-full shrink-0 flex-col border-l bg-rail xl:flex',
        showMap ? 'w-[26rem] 2xl:w-[32rem]' : 'w-72 overflow-y-auto scrollbar-thin'
      )}
    >
      <div className="flex h-14 shrink-0 items-center justify-between border-b pl-3 pr-2">
        <div role="tablist" aria-label="Repository panel" className="flex items-center gap-1">
          {(['details', 'map'] as const).map((t) => (
            <button
              key={t}
              role="tab"
              aria-selected={tab === t}
              onClick={() => setTab(t)}
              className={cn(
                'h-8 rounded-md px-2.5 text-sm transition-colors',
                tab === t
                  ? 'bg-raised font-medium text-fg'
                  : 'text-fg-subtle hover:bg-surface hover:text-fg'
              )}
            >
              {t === 'details' ? 'Details' : 'Map'}
            </button>
          ))}
        </div>
        {showMap && (
          <Tooltip content="Open larger" side="bottom">
            <IconButton aria-label="Open the map larger" onClick={() => setMapExpanded(true)}>
              <Maximize2 className="h-3.5 w-3.5" />
            </IconButton>
          </Tooltip>
        )}
      </div>

      {showMap ? (
        <>
          {/* The panel's copy unmounts while the larger one is open, so two
              canvases never compete for the same cached data. */}
          {!mapExpanded && <RepoMap chatId={session.id} />}
          <Dialog open={mapExpanded} onOpenChange={setMapExpanded}>
            <DialogContent
              title={`${session.repo_name} map`}
              className="flex h-[min(85vh,900px)] max-w-6xl flex-col p-0 [&>div:first-child]:mb-0 [&>div:first-child]:border-b [&>div:first-child]:px-5 [&>div:first-child]:py-3"
            >
              <div className="flex min-h-0 flex-1 flex-col">
                <RepoMap chatId={session.id} />
              </div>
            </DialogContent>
          </Dialog>
        </>
      ) : !session ? (
        <p className="px-5 py-4 text-[13px] leading-relaxed text-fg-subtle">
          Select a repository to see its details.
        </p>
      ) : (
        <dl className="flex flex-col gap-5 px-5 py-5 text-[13px]">
          <div>
            <dt className="mb-1 text-fg-subtle">Status</dt>
            <dd className="flex items-center gap-2 text-fg">
              <span className="h-2 w-2 rounded-full bg-ok" aria-hidden />
              Indexed and ready
            </dd>
          </div>
          <div>
            <dt className="mb-1 text-fg-subtle">Source</dt>
            <dd>
              <CopyValue value={session.url} display={session.url.replace(/^https?:\/\//, '')} />
            </dd>
          </div>
          <div>
            <dt className="mb-1 text-fg-subtle">Model</dt>
            <dd className="text-fg">{model}</dd>
          </div>
          <div>
            <dt className="mb-1 text-fg-subtle">Messages in this session</dt>
            <dd className="tabular-nums text-fg">{messageCount}</dd>
          </div>
        </dl>
      )}
    </aside>
  )
}
