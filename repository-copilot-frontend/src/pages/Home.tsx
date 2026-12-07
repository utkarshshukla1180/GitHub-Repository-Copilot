import { Sidebar } from '@/components/Sidebar/Sidebar'
import { BrandMark } from '@/components/ui/BrandMark'
import { TopBar } from '@/components/TopBar/TopBar'
import { RepositoryInput } from '@/components/RepositoryInput/RepositoryInput'
import { LoadingScreen } from '@/components/LoadingScreen/LoadingScreen'
import { ChatWindow } from '@/components/ChatWindow/ChatWindow'
import { RepositoryInfoPanel } from '@/components/RightPanel/RepositoryInfoPanel'
import { useSessions } from '@/hooks/useSessions'
import { useCloneRepository } from '@/hooks/useCloneRepository'
import { useAppState } from '@/lib/store'

export function Home() {
  const { isLoading: loadingSessions } = useSessions()
  const { sessions, activeSessionId, rightPanelOpen, showRepositoryInput } = useAppState()
  const { clone, stage, error, isCloning } = useCloneRepository()

  const activeSession = sessions.find((s) => s.id === activeSessionId) ?? null
  const showHero = showRepositoryInput

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-canvas text-fg">
      <Sidebar loadingSessions={loadingSessions} />

      <div className="flex min-w-0 flex-1 flex-col">
        {!showHero && <TopBar session={activeSession} />}

        <div className="flex min-h-0 flex-1">
          <main className="flex min-h-0 min-w-0 flex-1 flex-col">
            {showHero ? (
              <div className="flex flex-1 overflow-y-auto scrollbar-thin">
                <div className="m-auto w-full max-w-xl px-6 py-16">
                  <div className="mb-6 flex h-11 w-11 items-center justify-center rounded-xl bg-accent shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]">
                    <BrandMark className="h-6 w-6 text-white" />
                  </div>
                  <h1 className="max-w-[24ch] text-2xl font-medium leading-tight tracking-[-0.015em] text-fg sm:text-[1.75rem]">
                    Read code like you wrote it.
                  </h1>

                  <div className="mt-6">
                    <RepositoryInput
                      onSubmit={(url) => clone(url)}
                      disabled={isCloning}
                      errorMessage={error?.message}
                    />
                  </div>

                  {isCloning && (
                    <div className="mt-8 border-t pt-6">
                      <LoadingScreen stage={stage} />
                    </div>
                  )}
                </div>
              </div>
            ) : activeSession ? (
              <ChatWindow key={activeSession.id} session={activeSession} />
            ) : (
              <div className="flex flex-1 items-center justify-center px-6 text-center text-sm text-fg-subtle">
                Pick a repository from the sidebar, or add a new one.
              </div>
            )}
          </main>

          {!showHero && rightPanelOpen && <RepositoryInfoPanel session={activeSession} />}
        </div>
      </div>
    </div>
  )
}
