import { useState } from 'react'
import { Check, Copy } from 'lucide-react'
import type { Session } from '@/types/Session'
import { useAppState } from '@/lib/store'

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

  return (
    <aside
      aria-label="Repository details"
      className="hidden h-full w-72 shrink-0 flex-col overflow-y-auto scrollbar-thin border-l bg-rail xl:flex"
    >
      <div className="flex h-14 shrink-0 items-center border-b px-5">
        <h2 className="text-sm font-semibold text-fg">Details</h2>
      </div>

      {!session ? (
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
