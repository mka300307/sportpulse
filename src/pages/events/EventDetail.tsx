import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Activity, Users, ShieldCheck } from 'lucide-react'
import { requireSupabase } from '../../lib/supabase'
import { rupiah, dateLabel } from '../../lib/format'
import type { SportEvent } from '../../types'
import Stat from '../../components/Stat'
import Status from '../../components/Status'


function EventDetail() {
  const { eventId } = useParams()

  const [event, setEvent] = useState<SportEvent | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [updatingStatus, setUpdatingStatus] = useState(false)

  // Mengambil detail event
  useEffect(() => {
    let isMounted = true

    async function fetchEvent() {
      if (!eventId) {
        setError('ID event tidak ditemukan.')
        setLoading(false)
        return
      }

      try {
        setLoading(true)
        setError('')

        const { data, error } = await requireSupabase()
          .from('events')
          .select('*')
          .eq('id', eventId)
          .single()

        if (error) throw error

        if (isMounted) {
          setEvent(data as SportEvent)
        }
      } catch (err) {
        if (isMounted) {
          setError(
            err instanceof Error
              ? err.message
              : 'Gagal mengambil detail event.'
          )
        }
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    fetchEvent()

    return () => {
      isMounted = false
    }
  }, [eventId])

  // Memperbarui status event
  async function updateStatus(status: string) {
    if (!eventId || !event || updatingStatus) return

    try {
      setUpdatingStatus(true)
      setError('')

      const { error } = await requireSupabase()
        .from('events')
        .update({ status })
        .eq('id', eventId)

      if (error) throw error

      setEvent((current) =>
        current
          ? {
              ...current,
              status: status as SportEvent['status']
            }
          : current
      )
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Gagal memperbarui status event.'
      )
    } finally {
      setUpdatingStatus(false)
    }
  }

  // Loading
  if (loading) {
    return (
      <div className="empty-state">
        Memuat detail event…
      </div>
    )
  }

  // Error saat mengambil data
  if (error && !event) {
    return (
      <div className="alert-error">
        {error}
      </div>
    )
  }

  // Event tidak ditemukan
  if (!event) {
    return (
      <div className="empty-state">
        Event tidak ditemukan.
      </div>
    )
  }

  return (
    <>
      {/* =========================
          HEADER EVENT
      ========================= */}
      <div className="welcome-row event-detail-header">
        <div>
          <Link to="/app/events" className="text-link">
            ← Kembali ke event
          </Link>

          <h1>{event.name}</h1>

          <p>
            {event.description || 'Belum ada deskripsi.'}
          </p>
        </div>

        <Status status={event.status} />
      </div>

      {/* Error saat memperbarui status */}
      {error && (
        <div className="alert-error">
          {error}
        </div>
      )}

      {/* =========================
          FOTO DAN STATISTIK EVENT
      ========================= */}
      <div className="event-overview">

        {/* Foto Event */}
        <div className="event-image-container">
          {event.image_url ? (
            <img
              src={event.image_url}
              alt={`Foto ${event.name}`}
              className="event-detail-image"
            />
          ) : (
            <div className="event-image-placeholder">
              <Activity size={38} />
              <span>Belum ada foto event</span>
            </div>
          )}
        </div>

        {/* Statistik Event */}
        <div className="event-statistics">

          <Stat
            icon={<Users />}
            label="Target Peserta"
            value={String(event.target_participants)}
            hint="Target event"
          />

          <Stat
            icon={<Activity />}
            label="Estimasi Peserta"
            value={String(event.estimated_participants)}
            hint="Proyeksi peserta"
          />

          <Stat
            icon={<ShieldCheck />}
            label="Kapasitas"
            value={String(event.capacity ?? '—')}
            hint="Kapasitas lokasi"
          />

        </div>
      </div>

      {/* =========================
          INFORMASI EVENT
      ========================= */}
      <section className="panel detail-panel">
        <div className="panel-head">
          <div>
            <h3>Informasi Event</h3>
            <p>Informasi lengkap mengenai penyelenggaraan event.</p>
          </div>
        </div>

        <div className="detail-grid">

          <div>
            <small>Tanggal</small>
            <b>{dateLabel(event.event_date)}</b>
          </div>

          <div>
            <small>Lokasi</small>
            <b>{event.location || '—'}</b>
          </div>

          <div>
            <small>Penyelenggara</small>
            <b>{event.organizer || '—'}</b>
          </div>

          <div>
            <small>Status</small>
            <b>
              <Status status={event.status} />
            </b>
          </div>
          <div>
            <small>Harga Tiket</small>
            <b>
              {Number(event.ticket_price || 0) > 0
                ? rupiah(Number(event.ticket_price))
                : 'Gratis'}
            </b>
          </div>

        </div>

        {/* =========================
            AKSI EVENT
        ========================= */}
        <div className="detail-actions">

          <label>
            Ubah status

            <select
              value={event.status}
              onChange={(e) => updateStatus(e.target.value)}
              disabled={updatingStatus}
            >
              <option value="draft">Draft</option>
              <option value="published">Dipublikasikan</option>
              <option value="ongoing">Berlangsung</option>
              <option value="completed">Selesai</option>
              <option value="cancelled">Dibatalkan</option>
            </select>
          </label>

          <Link
            className="btn btn-primary"
            to="/app/budget"
          >
            Kelola Anggaran
          </Link>

          <Link
            className="btn btn-outline"
            to="/app/simulator"
          >
            Buka Simulasi
          </Link>

        </div>
      </section>
    </>
  )
}

export default EventDetail
