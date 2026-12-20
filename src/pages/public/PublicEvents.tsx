import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Activity, CalendarDays, Users } from 'lucide-react'
import { requireSupabase } from '../../lib/supabase'
import { rupiah, dateLabel } from '../../lib/format'
import type { SportEvent } from '../../types'

function PublicEvents() {
  const [events, setEvents] = useState<SportEvent[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    async function loadEvents() {
      try {
        const db = requireSupabase()

        const { data, error } = await db
          .from('events')
          .select(`
            id,
            name,
            image_url,
            description,
            event_date,
            location,
            organizer,
            target_participants,
            estimated_participants,
            capacity,
            ticket_price,
            status,
            created_at
          `)
          .eq('status', 'published')
          .order('event_date', { ascending: true })

        if (error) throw error

        if (active) {
          setEvents((data || []) as SportEvent[])
        }
        } catch (err) {
          console.error('GAGAL MEMUAT PUBLIC EVENTS:', err)

          if (active) {
            setError(
              err instanceof Error
                ? err.message
                : 'Gagal memuat daftar event.'
            )
          }
        } finally {
        if (active) setLoading(false)
      }
    }

    loadEvents()

    return () => {
      active = false
    }
  }, [])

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
        </nav>
      </header>

      <div className="public-content">
        <span className="eyebrow">PUBLIC EVENTS</span>
        <h1>Temukan Event Olahraga</h1>
        <p>
          Jelajahi berbagai event olahraga yang telah dipublikasikan
          oleh penyelenggara.
        </p>

        {error && (
          <div className="alert-error">{error}</div>
        )}

        {loading ? (
          <div className="empty-state">
            Memuat daftar event...
          </div>
        ) : events.length === 0 ? (
          <div className="empty-state">
            <CalendarDays size={30} />
            <b>Belum ada event tersedia</b>
            <span>
              Event yang sudah dipublikasikan akan muncul di halaman ini.
            </span>
          </div>
        ) : (
          <div className="public-event-grid">
            {events.map(event => (
              <article
                className="public-event-card"
                key={event.id}
              >
                <Link
                  to={`/events/${event.id}`}
                  className="public-event-card-link"
                >
                  {event.image_url ? (
                    <img
                      src={event.image_url}
                      alt={event.name}
                      className="public-event-image"
                    />
                  ) : (
                    <div className="event-icon">
                      <Activity />
                    </div>
                  )}

                  <div className="public-event-card-content">
                    <span className="public-event-category">
                      EVENT OLAHRAGA
                    </span>

                    <h3>{event.name}</h3>

                    <p>
                      {event.description ||
                        'Informasi event akan segera diperbarui.'}
                    </p>

                    <div className="public-event-meta">
                      <span>
                        <CalendarDays size={15} />
                        {dateLabel(event.event_date)}
                      </span>

                      <span>
                        <Users size={15} />
                        {event.estimated_participants || 0} peserta
                      </span>
                    </div>

                    <div className="public-event-card-footer">
                      <strong>
                        {Number(event.ticket_price || 0) > 0
                          ? rupiah(Number(event.ticket_price))
                          : 'Gratis'}
                      </strong>

                      <span>
                        Lihat Detail →
                      </span>
                    </div>
                  </div>
                </Link>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default PublicEvents
