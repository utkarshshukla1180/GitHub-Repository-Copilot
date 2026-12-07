import { useRef, useState, type KeyboardEvent } from 'react'
import { ArrowUp } from 'lucide-react'
import { cn } from '@/lib/utils'

interface MessageInputProps {
  onSend: (text: string) => void
  disabled: boolean
  placeholder?: string
}

export function MessageInput({ onSend, disabled, placeholder }: MessageInputProps) {
  const [value, setValue] = useState('')
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const canSend = !!value.trim() && !disabled

  const submit = () => {
    if (!canSend) return
    onSend(value.trim())
    setValue('')
    if (textareaRef.current) textareaRef.current.style.height = 'auto'
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault()
      submit()
    }
  }

  const autoGrow = (el: HTMLTextAreaElement) => {
    el.style.height = 'auto'
    el.style.height = Math.min(el.scrollHeight, 200) + 'px'
  }

  return (
    <div className="bg-canvas px-4 pb-4 md:px-8">
      <div className="mx-auto max-w-3xl">
        <div
          className="flex cursor-text items-end gap-2 rounded-xl border border-line-strong bg-surface p-2 pl-4 transition-colors focus-within:border-fg-subtle"
          onClick={() => textareaRef.current?.focus()}
        >
          <label htmlFor="question" className="sr-only">
            Ask a question about this repository
          </label>
          <textarea
            id="question"
            ref={textareaRef}
            value={value}
            onChange={(e) => {
              setValue(e.target.value)
              autoGrow(e.target)
            }}
            onKeyDown={handleKeyDown}
            disabled={disabled}
            rows={1}
            placeholder={placeholder ?? 'Ask about this repository'}
            className="max-h-[200px] min-h-[36px] w-full flex-1 resize-none bg-transparent py-2 text-[15px] leading-6 text-fg placeholder:text-fg-subtle focus:outline-none disabled:opacity-60"
          />
          <button
            onClick={submit}
            disabled={!canSend}
            aria-label="Send question"
            className={cn(
              'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors',
              canSend ? 'bg-accent text-white hover:bg-accent-hover' : 'bg-raised text-fg-subtle'
            )}
          >
            <ArrowUp className="h-4 w-4" strokeWidth={2.25} />
          </button>
        </div>
        <p className="mt-2 hidden text-center text-xs text-fg-subtle sm:block">
          <kbd className="font-sans">Enter</kbd> to send, <kbd className="font-sans">Shift + Enter</kbd>{' '}
          for a new line
        </p>
      </div>
    </div>
  )
}
