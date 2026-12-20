import { useEffect, useState } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { supabase } from './lib/supabase'
import type { Profile } from './types'
import Landing from './pages/public/Landing'
import PublicEvents from './pages/public/PublicEvents'
import PublicEventDetail from './pages/public/PublicEventDetail'
import AuthPage from './pages/auth/AuthPage'
import Shell from './layout/Shell'

function App() {
  const [session, setSession] = useState<any>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [authReady, setAuthReady] = useState(false)

  useEffect(() => {
    if (!supabase) { setAuthReady(true); return }
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setAuthReady(true) })
    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => setSession(next))
    return () => listener.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!session?.user?.id || !supabase) { setProfile(null); return }
    supabase.from('profiles').select('*').eq('id', session.user.id).single()
      .then(({ data }) => setProfile(data as Profile | null))
  }, [session])

  if (!authReady) return <div className="screen-center">Menyiapkan SPORTPULSE…</div>

  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/events" element={<PublicEvents />} />
      <Route path="/events/:eventId" element={<PublicEventDetail />} />
      <Route path="/login" element={session ? <Navigate to="/app" /> : <AuthPage mode="login" />} />
      <Route path="/register" element={session ? <Navigate to="/app" /> : <AuthPage mode="register" />} />
      <Route path="/app/*" element={session ? <Shell profile={profile} /> : <Navigate to="/login" replace />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
