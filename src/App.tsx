import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { AuthScreen } from './components/AuthScreen'
import { Dashboard } from './components/Dashboard'
import { supabase, hasSupabaseConfig } from './lib'
import './styles.css'

export default function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(hasSupabaseConfig)

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setLoading(false)
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
      setLoading(false)
    })
    return () => subscription.unsubscribe()
  }, [])

  if (loading) return <div className="loading-screen"><span className="brand-mark">F</span><span>Opening your workspace…</span></div>
  if (hasSupabaseConfig && !session) return <AuthScreen />
  return <Dashboard email={session?.user.email} preview={!hasSupabaseConfig} onSignOut={async () => { await supabase?.auth.signOut() }} />
}
