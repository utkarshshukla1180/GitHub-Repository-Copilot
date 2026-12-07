import { useEffect } from 'react'
import { Github, Info, LogOut, PanelLeftClose, PanelLeftOpen, Plus, Settings } from 'lucide-react'
import { RepositoryCard } from './RepositoryCard'
import { SettingsDialog } from '@/components/SettingsDialog/SettingsDialog'
import { Skeleton } from '@/components/ui/Skeleton'
import { Tooltip } from '@/components/ui/Tooltip'
import { IconButton } from '@/components/ui/Button'
import { useQueryClient } from '@tanstack/react-query'
import { useAppState } from '@/lib/store'
import { deleteSession } from '@/services/api'
import { supabase } from '@/lib/supabase'
import { BrandMark } from '@/components/ui/BrandMark'
import { useResizableWidth } from '@/hooks/useResizableWidth'
import { cn } from '@/lib/utils'

const REPO_URL = 'https://github.com/UTTI-BHAI/GitHub-Repository-Copilot'

// Below this width the sidebar shows just the repository name; wider, it has
// room for the full owner/name.
const SHOW_OWNER_FROM = 320

const footerItem =
  'flex h-8 w-full items-center gap-2.5 rounded-md px-2.5 text-[13px] text-fg-muted transition-colors hover:bg-surface hover:text-fg'

export function Sidebar({ loadingSessions }: { loadingSessions: boolean }) {
  const {
    sessions,
    activeSessionId,
    setActiveSessionId,
    histories,
    sidebarCollapsed,
    setSidebarCollapsed,
    setShowRepositoryInput,
    showRepositoryInput,
    removeSession,
  } = useAppState()
  const queryClient = useQueryClient()

  const handleDelete = async (sessionId: string) => {
    await deleteSession(sessionId)
    removeSession(sessionId)
    queryClient.invalidateQueries({ queryKey: ['sessions'] })
  }

  const { width, dragging, handleProps } = useResizableWidth({
    storageKey: 'rc.sidebarWidth',
    defaultWidth: 256,
    min: 200,
    max: 440,
    collapseBelow: 150,
    onCollapse: () => setSidebarCollapsed(true),
  })

  // Lets panels that open beside the sidebar (Settings, About) line up with
  // its right edge whatever width it is dragged to.
  useEffect(() => {
    const root = document.documentElement
    root.style.setProperty('--sidebar-w', `${sidebarCollapsed ? 56 : width}px`)
  }, [sidebarCollapsed, width])

  // The auth listener in App picks this up and returns to the login screen.
  const signOut = () => supabase.auth.signOut()

  const startNew = () => {
    setActiveSessionId(null)
    setShowRepositoryInput(true)
  }

  // The rail is the only form on small screens, and the collapsed form on
  // larger ones.
  const rail = (
    <aside
      className={cn(
        'h-full w-14 shrink-0 flex-col items-center gap-1 border-r bg-rail py-3',
        sidebarCollapsed ? 'flex' : 'flex md:hidden'
      )}
    >
      <div className="mb-2 flex h-8 w-8 items-center justify-center text-accent-fg">
        <BrandMark />
      </div>
      <Tooltip content="Expand sidebar" side="right">
        <IconButton
          onClick={() => setSidebarCollapsed(false)}
          aria-label="Expand sidebar"
          className="hidden md:flex"
        >
          <PanelLeftOpen className="h-4 w-4" />
        </IconButton>
      </Tooltip>
      <Tooltip content="Add repository" side="right">
        <IconButton onClick={startNew} aria-label="Add repository">
          <Plus className="h-4 w-4" />
        </IconButton>
      </Tooltip>
      <div className="mt-auto">
        <Tooltip content="Sign out" side="right">
          <IconButton onClick={signOut} aria-label="Sign out">
            <LogOut className="h-4 w-4" />
          </IconButton>
        </Tooltip>
      </div>
    </aside>
  )

  if (sidebarCollapsed) return rail

  return (
    <>
      {rail}
      <aside
        style={{ width }}
        className="relative hidden h-full shrink-0 flex-col border-r bg-rail md:flex"
      >
        <div
          {...handleProps}
          aria-label="Resize sidebar"
          title="Drag to resize, double-click to reset"
          className="group absolute -right-1.5 top-0 z-20 flex h-full w-3 cursor-col-resize justify-center focus-visible:outline-none"
        >
          <span
            aria-hidden
            className={cn(
              'h-full w-px transition-colors duration-150',
              dragging
                ? 'bg-accent-fg'
                : 'bg-transparent group-hover:bg-line-strong group-focus-visible:bg-accent-fg'
            )}
          />
        </div>
        <div className="flex h-14 items-center justify-between pl-4 pr-2.5">
          <div className="flex items-center gap-2 text-fg">
            <BrandMark className="text-accent-fg" />
            <span className="text-sm font-semibold tracking-tight">Repository Copilot</span>
          </div>
          <Tooltip content="Collapse sidebar" side="right">
            <IconButton onClick={() => setSidebarCollapsed(true)} aria-label="Collapse sidebar">
              <PanelLeftClose className="h-4 w-4" />
            </IconButton>
          </Tooltip>
        </div>

        <div className="px-2.5 pb-3">
          <button
            onClick={startNew}
            className={cn(
              'flex h-9 w-full items-center gap-2 rounded-md border px-2.5 text-[13px] font-medium transition-colors',
              showRepositoryInput
                ? 'border-line-strong bg-raised text-fg'
                : 'border-line text-fg-muted hover:border-line-strong hover:bg-surface hover:text-fg'
            )}
          >
            <Plus className="h-4 w-4" />
            Add repository
          </button>
        </div>

        <nav aria-label="Repositories" className="flex min-h-0 flex-1 flex-col">
          <h2 className="px-5 pb-1.5 pt-2 text-xs font-medium text-fg-subtle">Repositories</h2>
          <div className="flex-1 overflow-y-auto scrollbar-thin px-2.5 pb-3">
            <div className="flex flex-col gap-px">
              {loadingSessions &&
                Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-9 w-full" />)}

              {!loadingSessions && sessions.length === 0 && (
                <p className="px-2.5 py-2 text-[13px] leading-relaxed text-fg-subtle">
                  Repositories you add show up here.
                </p>
              )}

              {!loadingSessions &&
                sessions.map((session) => (
                  <RepositoryCard
                    key={session.id}
                    name={session.repo_name}
                    url={session.url}
                    active={session.id === activeSessionId && !showRepositoryInput}
                    messageCount={histories[session.id]?.length || 0}
                    showOwner={width >= SHOW_OWNER_FROM}
                    onClick={() => {
                      setActiveSessionId(session.id)
                      setShowRepositoryInput(false)
                    }}
                    onDelete={() => handleDelete(session.id)}
                  />
                ))}
            </div>
          </div>
        </nav>

        <div className="flex flex-col gap-px border-t px-2.5 py-2.5">
          <SettingsDialog defaultTab="settings">
            <button className={footerItem}>
              <Settings className="h-4 w-4" /> Settings
            </button>
          </SettingsDialog>
          <SettingsDialog defaultTab="about">
            <button className={footerItem}>
              <Info className="h-4 w-4" /> About
            </button>
          </SettingsDialog>
          <a href={REPO_URL} target="_blank" rel="noreferrer" className={footerItem}>
            <Github className="h-4 w-4" /> Source on GitHub
          </a>
          <button onClick={signOut} className={footerItem}>
            <LogOut className="h-4 w-4" /> Sign out
          </button>
        </div>
      </aside>
    </>
  )
}
