import { useState, type HTMLAttributes } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import rehypeHighlight from 'rehype-highlight'
import { Check, Copy, RotateCcw, ThumbsDown, ThumbsUp } from 'lucide-react'
import type { ChatMessage as ChatMessageType } from '@/types/Chat'
import { formatTimestamp, cn } from '@/lib/utils'
import { Tooltip } from '@/components/ui/Tooltip'
import { TypingIndicator } from './TypingIndicator'

interface ChatMessageProps {
  message: ChatMessageType
  onRegenerate?: () => void
  onVote?: (value: 'up' | 'down') => void
  isLatestAssistant?: boolean
  /** What the answer is waiting on, shown while it has no text yet. */
  pendingLabel?: string
}

function extractText(node: any): string {
  if (!node) return ''
  if (node.type === 'text') return node.value
  if (node.children) return node.children.map(extractText).join('')
  return ''
}

/** Reads the language from rehype-highlight's "language-xyz" class. */
function languageOf(node: any): string | null {
  const code = node?.children?.find((c: any) => c.tagName === 'code')
  const classes: string[] = code?.properties?.className ?? []
  const lang = classes.find((c) => typeof c === 'string' && c.startsWith('language-'))
  return lang ? lang.replace('language-', '') : null
}

/** Code block with a header that names the language and carries the copy action. */
function CodeBlock(props: HTMLAttributes<HTMLPreElement> & { node?: any }) {
  const { children, node, ...rest } = props
  const [copied, setCopied] = useState(false)
  const language = languageOf(node)

  const handleCopy = async () => {
    await navigator.clipboard.writeText(extractText(node))
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <div className="my-4 overflow-hidden rounded-lg border bg-surface">
      <div className="flex h-9 items-center justify-between border-b pl-4 pr-1.5">
        <span className="font-mono text-xs text-fg-subtle">{language ?? 'code'}</span>
        <button
          onClick={handleCopy}
          className="flex h-7 items-center gap-1.5 rounded px-2 text-xs text-fg-subtle transition-colors hover:bg-raised hover:text-fg"
        >
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre {...rest} className={cn(rest.className, 'scrollbar-thin !border-0 !rounded-none')}>
        {children}
      </pre>
    </div>
  )
}

const actionButton =
  'flex h-7 w-7 items-center justify-center rounded-md text-fg-subtle transition-colors hover:bg-raised hover:text-fg'

export function ChatMessageBubble({ message, onRegenerate, onVote, pendingLabel }: ChatMessageProps) {
  const [copiedMessage, setCopiedMessage] = useState(false)
  const isUser = message.role === 'user'

  const handleCopyMessage = async () => {
    await navigator.clipboard.writeText(message.content)
    setCopiedMessage(true)
    setTimeout(() => setCopiedMessage(false), 1500)
  }

  // Questions are short and sit to the right; answers are documents and take
  // the full reading column, with no bubble boxing in their code blocks.
  if (isUser) {
    return (
      <div className="group flex flex-col items-end gap-1">
        <div className="max-w-[85%] rounded-lg bg-bubble px-4 py-2.5 text-[15px] leading-relaxed text-white selection:bg-white/30">
          <p className="whitespace-pre-wrap break-words">{message.content}</p>
        </div>
        <div className="flex items-center gap-1 text-xs text-fg-subtle opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100">
          <time dateTime={message.createdAt} className="px-1">
            {formatTimestamp(message.createdAt)}
          </time>
          <Tooltip content={copiedMessage ? 'Copied' : 'Copy question'}>
            <button onClick={handleCopyMessage} className={actionButton} aria-label="Copy question">
              {copiedMessage ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            </button>
          </Tooltip>
        </div>
      </div>
    )
  }

  return (
    <article className="group flex flex-col gap-2">
      {message.content ? (
        <div className="md-content">
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            rehypePlugins={[rehypeHighlight]}
            components={{ pre: CodeBlock }}
          >
            {message.content}
          </ReactMarkdown>
          {message.isStreaming && <span className="caret animate-blink text-accent-fg" />}
        </div>
      ) : (
        <TypingIndicator label={pendingLabel ?? 'Writing the answer…'} />
      )}

      {!message.isStreaming && message.content && (
        <div className="-ml-1.5 flex items-center gap-0.5">
          <Tooltip content={copiedMessage ? 'Copied' : 'Copy answer'}>
            <button onClick={handleCopyMessage} className={actionButton} aria-label="Copy answer">
              {copiedMessage ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            </button>
          </Tooltip>
          <Tooltip content="Regenerate answer">
            <button onClick={onRegenerate} className={actionButton} aria-label="Regenerate answer">
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </Tooltip>
          <Tooltip content="Helpful">
            <button
              onClick={() => onVote?.('up')}
              aria-label="Mark as helpful"
              aria-pressed={message.vote === 'up'}
              className={cn(actionButton, message.vote === 'up' && 'text-ok hover:text-ok')}
            >
              <ThumbsUp className="h-3.5 w-3.5" />
            </button>
          </Tooltip>
          <Tooltip content="Not helpful">
            <button
              onClick={() => onVote?.('down')}
              aria-label="Mark as not helpful"
              aria-pressed={message.vote === 'down'}
              className={cn(actionButton, message.vote === 'down' && 'text-err hover:text-err')}
            >
              <ThumbsDown className="h-3.5 w-3.5" />
            </button>
          </Tooltip>
          <time
            dateTime={message.createdAt}
            className="ml-2 text-xs text-fg-subtle opacity-0 transition-opacity group-hover:opacity-100"
          >
            {formatTimestamp(message.createdAt)}
          </time>
        </div>
      )}
    </article>
  )
}
