import { useState } from 'react'
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/Dialog'
import { ModelSelector } from '@/components/ModelSelector/ModelSelector'
import { cn } from '@/lib/utils'

type Tab = 'settings' | 'about'

const TAB_LABELS: Record<Tab, string> = { settings: 'Settings', about: 'About' }

export function SettingsDialog({
  children,
  defaultTab = 'settings',
}: {
  children: React.ReactNode
  defaultTab?: Tab
}) {
  const [open, setOpen] = useState(false)
  const [tab, setTab] = useState<Tab>(defaultTab)

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        setOpen(v)
        if (v) setTab(defaultTab)
      }}
    >
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent title={TAB_LABELS[tab]} placement="sidebar">
        <div role="tablist" className="-mt-1 mb-6 flex gap-5 border-b">
          {(Object.keys(TAB_LABELS) as Tab[]).map((t) => (
            <button
              key={t}
              role="tab"
              aria-selected={tab === t}
              onClick={() => setTab(t)}
              className={cn(
                '-mb-px border-b-2 pb-2.5 text-[13px] font-medium transition-colors',
                tab === t
                  ? 'border-accent-fg text-fg'
                  : 'border-transparent text-fg-subtle hover:text-fg'
              )}
            >
              {TAB_LABELS[t]}
            </button>
          ))}
        </div>

        {tab === 'settings' ? (
          <div className="flex items-start justify-between gap-6">
            <div>
              <p className="text-sm font-medium text-fg">Model</p>
              <p className="mt-1 max-w-[30ch] text-[13px] leading-relaxed text-fg-subtle">
                Used for every answer. More providers turn on as backend support lands.
              </p>
            </div>
            <ModelSelector className="border border-line-strong bg-canvas" />
          </div>
        ) : (
          <div className="space-y-4 text-sm leading-relaxed text-fg-muted">
            <p>
              Repository Copilot reads and indexes a public GitHub repository, then answers questions
              about it. Code is split along its syntax tree, retrieved with hybrid search, and passed
              to the model so answers stay grounded in the source.
            </p>
            <p className="text-[13px] text-fg-subtle">Version 1.0.0</p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
