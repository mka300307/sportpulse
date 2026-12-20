import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Activity, Eye, EyeOff } from 'lucide-react'
import { requireSupabase, isSupabaseConfigured } from '../../lib/supabase'

function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const navigate = useNavigate()
  const [showPassword, setShowPassword] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError('')

    try {
      const db = requireSupabase()

      if (mode === 'login') {
        const { error } = await db.auth.signInWithPassword({
          email: email.trim(),
          password,
        })

        if (error) throw error

        navigate('/app')
      } else {
        const { data, error } = await db.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              full_name: name.trim(),
              role: 'committee',
            },
          },
        })

        if (error) throw error

        if (data.session) {
          navigate('/app')
        } else {
          setError(
            'Akun berhasil dibuat, tetapi sesi belum tersedia. Pastikan Confirm email sudah dinonaktifkan di Supabase.'
          )
        }
      }
    } catch (err: any) {
        const message = err?.message?.toLowerCase() || ''

        if (mode === 'login') {
          if (
            message.includes('invalid login credentials') ||
            message.includes('user not found') ||
            message.includes('email not found')
          ) {
            setError('Email atau Password salah')
          } 
        } else {
          if (message.includes('already registered')) {
            setError('Email sudah terdaftar. Silakan masuk.')
          } else if (message.includes('password')) {
            setError('Password harus memiliki minimal 8 karakter.')
          } else {
            setError('Gagal membuat akun. Silakan coba lagi.')
          }
        }
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="auth-layout">
      <Link to="/" className="brand auth-brand">
        <span className="brand-mark">
          <Activity size={21} />
        </span>
        SPORT<span>PULSE</span>
      </Link>

      <div className="auth-card">
        <div className="eyebrow">
          SPORTS EVENT DECISION PLATFORM
        </div>

        <h1>
          {mode === 'login'
            ? 'Selamat datang kembali'
            : 'Mulai bersama SPORTPULSE'}
        </h1>

        <p>
          {mode === 'login'
            ? 'Masuk untuk melanjutkan pengelolaan event kamu.'
            : 'Buat akun panitia untuk mulai merencanakan event.'}
        </p>

        <form onSubmit={submit}>
          {mode === 'register' && (
            <label>
              Nama lengkap
              <input
                type="text"
                required
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="Nama kamu"
              />
            </label>
          )}

          <label>
            Email
            <input
              type="email"
              required
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="nama@email.com"
            />
          </label>

          <label>
            Password
            <div className="password-input-wrapper">
              <input
                type={showPassword ? 'text' : 'password'}
                minLength={8}
                required
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="Minimal 8 karakter"
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
              >
                {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>
          </label>

          {error && (
            <div className="inline-error">{error}</div>
          )}

          <button
            className="btn btn-primary btn-full"
            disabled={busy}
          >
            {busy
              ? 'Memproses…'
              : mode === 'login'
                ? 'Masuk'
                : 'Buat Akun'}
          </button>
        </form>

        <div className="auth-switch">
          {mode === 'login'
            ? 'Belum punya akun?'
            : 'Sudah punya akun?'}{' '}
          <Link to={mode === 'login' ? '/register' : '/login'}>
            {mode === 'login' ? 'Daftar' : 'Masuk'}
          </Link>
        </div>

        {!isSupabaseConfigured && (
          <div className="setup-hint">
            Konfigurasi Supabase diperlukan. Isi URL dan anon key
            project pada file .env.local.
          </div>
        )}
      </div>
    </div>
  )
}


export default AuthPage
