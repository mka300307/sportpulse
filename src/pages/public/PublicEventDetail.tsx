import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Activity, CalendarDays, Users, ShieldCheck } from 'lucide-react'
import { requireSupabase } from '../../lib/supabase'
import { rupiah, dateLabel } from '../../lib/format'    
import type { SportEvent } from '../../types'


function PublicEventDetail() {
  const { eventId } = useParams()

  const [event, setEvent] = useState<SportEvent | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    async function loadEvent() {
      try {
        if (!eventId) {
          throw new Error('ID event tidak ditemukan.')
        }

        const { data, error } = await requireSupabase()
          .from('events')
          .select('*')
          .eq('id', eventId)
          .eq('status', 'published')
          .single()

        if (error) throw error

        if (active) {
          setEvent(data as SportEvent)
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : 'Gagal memuat detail event.'
          )
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    loadEvent()

    return () => {
      active = false
    }
  }, [eventId])

  if (loading) {
    return (
      <div className="public-page">
        <div className="empty-state">
          Memuat detail event...
        </div>
      </div>
    )
  }

  if (error || !event) {
    return (
      <div className="public-page">
        <header className="landing-nav">
          <Link to="/" className="brand">
            <span className="brand-mark">
              <Activity />
            </span>
            SPORT<span>PULSE</span>
          </Link>
        </header>

        <div className="public-content">
          <Link to="/events" className="text-link">
            ← Kembali ke daftar event
          </Link>

          <div className="empty-state">
            <Activity size={30} />
            <b>Event tidak ditemukan</b>
            <span>
              {error || 'Event mungkin sudah tidak dipublikasikan.'}
            </span>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="public-page">
      <header className="landing-nav">
        <Link to="/" className="brand">
          <span className="brand-mark">
            <Activity />
          </span>
          SPORT<span>PULSE</span>
        </Link>

        <nav>
          <Link to="/">Beranda</Link>
          <Link to="/events">Jelajahi Event</Link>
        </nav>
      </header>

      <main className="public-detail-content">
        <Link to="/events" className="text-link public-back-link">
          ← Kembali ke daftar event
        </Link>

        <section className="public-detail-hero">
          <div className="public-detail-image">
            {event.image_url ? (
              <img
                src={event.image_url}
                alt={event.name}
              />
            ) : (
              <div className="public-detail-image-placeholder">
                <Activity size={48} />
                <span>Foto event belum tersedia</span>
              </div>
            )}
          </div>

          <div className="public-detail-summary">
            <span className="eyebrow">
              EVENT OLAHRAGA
            </span>

            <h1>{event.name}</h1>

            <p>
              {event.description ||
                'Belum ada deskripsi untuk event ini.'}
            </p>

            <div className="public-detail-info">
              <div>
                <CalendarDays size={18} />
                <span>
                  <small>Tanggal Pelaksanaan</small>
                  <b>{dateLabel(event.event_date)}</b>
                </span>
              </div>

              <div>
                <Activity size={18} />
                <span>
                  <small>Lokasi</small>
                  <b>{event.location || 'Belum ditentukan'}</b>
                </span>
              </div>

              <div>
                <Users size={18} />
                <span>
                  <small>Penyelenggara</small>
                  <b>{event.organizer || 'Penyelenggara event'}</b>
                </span>
              </div>
            </div>

            <div className="public-ticket-box">
              <div>
                <small>Harga Tiket</small>
                <strong>
                  {Number(event.ticket_price || 0) > 0
                    ? rupiah(Number(event.ticket_price))
                    : 'Gratis'}
                </strong>
              </div>

              <span className="public-ticket-label">
                Informasi Tiket
              </span>
            </div>
          </div>
        </section>

        <section className="public-detail-stats">
          <div className="public-detail-stat">
            <Users size={21} />
            <div>
              <small>Target Peserta</small>
              <strong>
                {Number(event.target_participants || 0).toLocaleString('id-ID')}
              </strong>
              <span>Orang</span>
            </div>
          </div>

          <div className="public-detail-stat">
            <Activity size={21} />
            <div>
              <small>Estimasi Peserta</small>
              <strong>
                {Number(event.estimated_participants || 0).toLocaleString('id-ID')}
              </strong>
              <span>Orang</span>
            </div>
          </div>

          <div className="public-detail-stat">
            <ShieldCheck size={21} />
            <div>
              <small>Kapasitas Maksimal</small>
              <strong>
                {event.capacity
                  ? Number(event.capacity).toLocaleString('id-ID')
                  : '—'}
              </strong>
              <span>Orang</span>
            </div>
          </div>
        </section>

        <section className="panel public-detail-description">
          <div className="panel-head">
            <div>
              <h3>Tentang Event</h3>
              <p>Informasi lengkap penyelenggaraan event.</p>
            </div>
          </div>

          <p>
            {event.description ||
              'Informasi mengenai event ini belum tersedia.'}
          </p>
        </section>

        <div className="public-detail-footer">
          <div>
            <b>Tertarik dengan event ini?</b>
            <p>
              Hubungi penyelenggara untuk mendapatkan informasi
              lebih lanjut mengenai pelaksanaan event.
            </p>
          </div>

          <Link to="/events" className="btn btn-outline">
            Jelajahi Event Lain
          </Link>
        </div>
      </main>
    </div>
  )
}

export default PublicEventDetail
