import { useEffect, useRef } from 'react'
import { AlertCircle } from 'lucide-react'
import { ChatMessageBubble } from './ChatMessage'
import { MessageInput } from './MessageInput'
import { useChat } from '@/hooks/useChat'
import type { Session } from '@/types/Session'

const STARTER_QUESTIONS = [
  'Give me a tour of the folder structure',
  'Where does a request enter the app?',
  'How is configuration loaded?',
  'Which parts have tests, and which don’t?',
]

export function ChatWindow({ session }: { session: Session }) {
  const { messages, send, regenerate, vote, isThinking, phase, error } = useChat(session.id)
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages.length, messages[messages.length - 1]?.content])

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div ref={scrollRef} className="flex-1 overflow-y-auto scrollbar-thin">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-5 pb-10 pt-8 md:px-8">
          {messages.length === 0 && (
            <div className="animate-fade-in pt-[8vh]">
              <h2 className="text-xl font-medium tracking-tight text-fg">
                What do you want to know about{' '}
                <span className="font-mono text-[0.95em]">{session.repo_name}</span>?
              </h2>
              <p className="mt-2 text-sm text-fg-muted">
                The repository is indexed. Ask about architecture, a specific function, or how two
                files relate.
              </p>
              <div className="mt-6 grid gap-2 sm:grid-cols-2">
                {STARTER_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    onClick={() => send(q)}
                    disabled={isThinking}
                    className="rounded-lg border px-4 py-3 text-left text-sm text-fg-muted transition-colors hover:border-line-strong hover:bg-surface hover:text-fg disabled:opacity-50"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((message, idx) => (
            <ChatMessageBubble
              key={message.id}
              message={message}
              isLatestAssistant={idx === messages.length - 1 && message.role === 'assistant'}
              onRegenerate={() => regenerate(message.id)}
              onVote={(v) => vote(message.id, v)}
              pendingLabel={phase === 'thinking' ? 'Searching the code…' : 'Writing the answer…'}
            />
          ))}

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-err/30 bg-err/[0.06] px-4 py-3 text-sm text-fg"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-err" />
              <span>{error.message}</span>
            </div>
          )}
        </div>
      </div>

      <MessageInput onSend={send} disabled={isThinking} />
    </div>
  )
}
