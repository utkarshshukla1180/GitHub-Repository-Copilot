import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { BrandMark } from '@/components/ui/BrandMark'
import { supabase } from '@/lib/supabase'

export function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email || !password || busy) return

    setError(null)
    setBusy(true)

    const { error } = await supabase.auth.signInWithPassword({ email, password })

    // On success the auth listener in App swaps this screen out, so there is
    // nothing to do here except surface a failure.
    if (error) {
      setError(error.message)
      setBusy(false)
    }
  }

  const handleGoogle = async () => {
    setError(null)

    // Sends the browser to Google, which returns to Supabase, which returns
    // here. redirectTo must also be listed under Redirect URLs in the
    // Supabase dashboard or the round trip is rejected.
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    })

    if (error) setError(error.message)
  }

  return (
    <div className="flex min-h-dvh bg-canvas px-6 py-10">
      <main className="m-auto w-full max-w-[22rem]">
        <div className="mb-10 flex items-center gap-2 text-fg">
          <BrandMark className="text-accent-fg" />
          <span className="text-sm font-semibold tracking-tight">Repository Copilot</span>
        </div>

        <h1 className="text-2xl font-medium tracking-[-0.015em] text-fg">Sign in</h1>
        <p className="mt-2 text-sm leading-relaxed text-fg-muted">
          Ask questions about any public GitHub repository and get answers drawn from its source.
        </p>

        <button
          type="button"
          onClick={handleGoogle}
          className="mt-8 flex h-10 w-full items-center justify-center gap-2.5 rounded-md border border-line-strong bg-surface text-sm font-medium text-fg transition-colors hover:bg-raised"
        >
          <GoogleMark />
          Continue with Google
        </button>

        <div className="my-6 flex items-center gap-3 text-xs text-fg-subtle">
          <span className="h-px flex-1 bg-line" />
          or use email
          <span className="h-px flex-1 bg-line" />
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
          <div>
            <label htmlFor="email" className="mb-1.5 block text-[13px] font-medium text-fg-muted">
              Email
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="password" className="mb-1.5 block text-[13px] font-medium text-fg-muted">
              Password
            </label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={inputClass}
            />
          </div>

          {error && (
            <p role="alert" className="text-[13px] text-err">
              {error}
            </p>
          )}

          <Button type="submit" disabled={busy || !email || !password} className="mt-1 h-10 w-full">
            {busy ? 'Signing in…' : 'Sign in'}
          </Button>
        </form>
      </main>
    </div>
  )
}

const inputClass =
  'h-10 w-full rounded-md border border-line-strong bg-surface px-3 text-sm text-fg transition-colors placeholder:text-fg-subtle hover:border-fg-subtle/60 focus:border-accent-fg focus:outline-none focus-visible:outline-none'

// Google's mark, inlined so the button doesn't depend on an external asset.
function GoogleMark() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 48 48" aria-hidden>
      <path
        fill="#FFC107"
        d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.05 6.05 29.27 4 24 4 13.5 4 5 12.5 5 23s8.5 19 19 19 19-8.5 19-19c0-1.3-.1-2.3-.4-3.5z"
      />
      <path
        fill="#FF3D00"
        d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.05 6.05 29.27 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"
      />
      <path
        fill="#4CAF50"
        d="M24 42c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 33.1 26.7 34 24 34c-5.3 0-9.7-3.3-11.3-8l-6.5 5C9.6 37.6 16.2 42 24 42z"
      />
      <path
        fill="#1976D2"
        d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.1-4.1 5.5l6.2 5.2C36.9 40.2 43 36 43 23c0-1.3-.1-2.3-.4-2.5z"
      />
    </svg>
  )
}