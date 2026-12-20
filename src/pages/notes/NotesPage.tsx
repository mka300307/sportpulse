import { useEffect, useState } from 'react'
import { Activity, AlertTriangle, CalendarDays, Check, FileText, Pencil, Plus, Trash2 } from 'lucide-react'
import { requireSupabase } from '../../lib/supabase'
import { dateLabel } from '../../lib/format'
import type { SportEvent } from '../../types'
import Modal from '../../components/Modal'
import Stat from '../../components/Stat'

function NotesPage() {
  const [notes, setNotes] = useState<any[]>([])
  const [events, setEvents] = useState<SportEvent[]>([])
  const [selectedEventId, setSelectedEventId] = useState('all')

  const [modal, setModal] = useState(false)
  const [editing, setEditing] = useState<any | null>(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)

  async function load() {
    setLoading(true)
    setError('')

    try {
      const db = requireSupabase()

      const [notesResult, eventsResult] = await Promise.all([
        db.from('decision_notes')
          .select('*')
          .order('created_at', { ascending: false }),

        db.from('events')
          .select('id,name')
          .order('created_at', { ascending: false }),
      ])

      if (notesResult.error) throw notesResult.error
      if (eventsResult.error) throw eventsResult.error

      setNotes(notesResult.data || [])
      setEvents((eventsResult.data || []) as SportEvent[])
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : 'Gagal memuat catatan keputusan.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  // Filter catatan berdasarkan event
  const filteredNotes = selectedEventId === 'all'
    ? notes
    : notes.filter(note => note.event_id === selectedEventId)

  function openAdd() {
    setEditing(null)
    setError('')
    setModal(true)
  }

  function openEdit(note: any) {
    setEditing(note)
    setError('')
    setModal(true)
  }

  function closeModal() {
    setModal(false)
    setEditing(null)
    setError('')
  }

  // Simpan catatan baru atau perubahan catatan
  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSaving(true)
    setError('')

    const f = new FormData(e.currentTarget)

    const payload = {
      event_id: String(f.get('event_id') || ''),
      title: String(f.get('title') || ''),
      decision: String(f.get('decision') || ''),
      reason: String(f.get('reason') || ''),
      assumptions: String(f.get('assumptions') || ''),
      consequences: String(f.get('consequences') || ''),
      status: String(f.get('status') || 'pending'),
    }

    try {
      const db = requireSupabase()

      if (editing) {
        const { error } = await db
          .from('decision_notes')
          .update(payload)
          .eq('id', editing.id)

        if (error) throw error
      } else {
        const { error } = await db
          .from('decision_notes')
          .insert(payload)

        if (error) throw error
      }

      setSelectedEventId(payload.event_id)
      closeModal()
      await load()
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : 'Gagal menyimpan catatan keputusan.'
      )
    } finally {
      setSaving(false)
    }
  }

  // Hapus catatan
  async function remove(note: any) {
    const confirmed = window.confirm(
      `Yakin ingin menghapus catatan "${note.title}"?`
    )

    if (!confirmed) return

    setError('')

    try {
      const { error } = await requireSupabase()
        .from('decision_notes')
        .delete()
        .eq('id', note.id)

      if (error) throw error

      await load()
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : 'Gagal menghapus catatan.'
      )
    }
  }

  function statusLabel(status: string) {
    const labels: Record<string, string> = {
      pending: 'Belum ditangani',
      in_progress: 'Sedang ditangani',
      completed: 'Selesai',
    }

    return labels[status] || 'Belum ditangani'
  }

  function statusClass(status: string) {
    const classes: Record<string, string> = {
      pending: 'status-draft',
      in_progress: 'status-ongoing',
      completed: 'status-completed',
    }

    return classes[status] || 'status-draft'
  }

  return (
    <>
      <div className="welcome-row">
        <div>
          <span className="eyebrow">DECISION LOG</span>
          <h1>Decision Notes</h1>
          <p>
            Dokumentasikan keputusan dan pantau tindak lanjut
            setiap event.
          </p>
        </div>

        <button
          className="btn btn-primary"
          onClick={openAdd}
          disabled={events.length === 0}
        >
          <Plus size={17} /> Catatan Baru
        </button>
      </div>

      {error && (
        <div className="alert-error">{error}</div>
      )}

      {/* Filter Event */}
      <section className="panel budget-filter">
        <div className="panel-head">
          <div>
            <h3>Pilih Event</h3>
            <p>
              Tampilkan catatan keputusan berdasarkan event.
            </p>
          </div>
          <CalendarDays size={20} />
        </div>

        <label className="field-label">
          Event
          <select
            value={selectedEventId}
            onChange={e => setSelectedEventId(e.target.value)}
          >
            <option value="all">Semua Event</option>

            {events.map(event => (
              <option key={event.id} value={event.id}>
                {event.name}
              </option>
            ))}
          </select>
        </label>
      </section>

      {/* Ringkasan Status */}
      <div className="stat-grid">
        <Stat
          icon={<FileText />}
          label="Total Catatan"
          value={String(filteredNotes.length)}
          hint="Catatan keputusan"
        />

        <Stat
          icon={<AlertTriangle />}
          label="Belum Ditangani"
          value={String(
            filteredNotes.filter(n => n.status === 'pending').length
          )}
          hint="Menunggu tindak lanjut"
        />

        <Stat
          icon={<Activity />}
          label="Sedang Ditangani"
          value={String(
            filteredNotes.filter(n => n.status === 'in_progress').length
          )}
          hint="Dalam proses"
        />

        <Stat
          icon={<Check />}
          label="Selesai"
          value={String(
            filteredNotes.filter(n => n.status === 'completed').length
          )}
          hint="Tindak lanjut selesai"
        />
      </div>

      {/* Daftar Catatan */}
      <section className="panel">
        <div className="panel-head">
          <div>
            <h3>Daftar Keputusan</h3>
            <p>
              {selectedEventId === 'all'
                ? 'Catatan dari seluruh event.'
                : `Catatan event ${
                    events.find(e => e.id === selectedEventId)?.name || ''
                  }.`}
            </p>
          </div>

          <span className="status status-published">
            {filteredNotes.length} Catatan
          </span>
        </div>

        {loading ? (
          <div className="empty-state">
            Memuat catatan keputusan…
          </div>
        ) : filteredNotes.length === 0 ? (
          <div className="empty-state">
            <FileText size={28} />
            <b>Belum ada catatan keputusan</b>
            <span>
              Catatan keputusan untuk event ini akan muncul di sini.
            </span>

            {events.length > 0 && (
              <button
                className="btn btn-primary"
                onClick={openAdd}
              >
                <Plus size={16} /> Catatan Baru
              </button>
            )}
          </div>
        ) : (
          <div className="notes-list">
            {filteredNotes.map(note => (
              <article className="note-card" key={note.id}>
                <div className="note-card-header">
                  <div>
                    <h3>{note.title}</h3>

                    <small>
                      {events.find(e => e.id === note.event_id)?.name || 'Event'}
                      {' · '}
                      {dateLabel(note.created_at)}
                    </small>
                  </div>

                  <span className={`status ${statusClass(note.status)}`}>
                    {statusLabel(note.status)}
                  </span>
                </div>

                <p>{note.decision}</p>

                <div className="note-meta">
                  <span>
                    <b>Alasan:</b> {note.reason || '—'}
                  </span>

                  <span>
                    <b>Asumsi:</b> {note.assumptions || '—'}
                  </span>

                  <span>
                    <b>Konsekuensi:</b> {note.consequences || '—'}
                  </span>
                </div>

                <div className="action-group note-actions">
                  <button
                    type="button"
                    className="action-btn action-edit"
                    onClick={() => openEdit(note)}
                  >
                    <Pencil size={15} />
                    <span>Edit</span>
                  </button>

                  <button
                    type="button"
                    className="action-btn action-delete"
                    onClick={() => remove(note)}
                  >
                    <Trash2 size={15} />
                    <span>Hapus</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Modal Tambah dan Edit */}
      {modal && (
        <Modal
          title={editing ? 'Edit Catatan Keputusan' : 'Catatan Keputusan Baru'}
          onClose={closeModal}
        >
          <form className="form-grid" onSubmit={save}>
            <label className="span-2">
              Event
              <select
                name="event_id"
                required
                defaultValue={
                  editing?.event_id ||
                  (selectedEventId !== 'all' ? selectedEventId : '')
                }
              >
                <option value="" disabled>
                  Pilih event
                </option>

                {events.map(event => (
                  <option key={event.id} value={event.id}>
                    {event.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="span-2">
              Judul keputusan
              <input
                name="title"
                required
                defaultValue={editing?.title || ''}
                placeholder="Contoh: Menambah sponsor utama"
              />
            </label>

            <label className="span-2">
              Keputusan
              <textarea
                name="decision"
                required
                rows={3}
                defaultValue={editing?.decision || ''}
                placeholder="Jelaskan keputusan yang diambil..."
              />
            </label>

            <label className="span-2">
              Alasan
              <textarea
                name="reason"
                rows={2}
                defaultValue={editing?.reason || ''}
                placeholder="Mengapa keputusan ini diambil?"
              />
            </label>

            <label className="span-2">
              Asumsi
              <textarea
                name="assumptions"
                rows={2}
                defaultValue={editing?.assumptions || ''}
                placeholder="Asumsi yang digunakan..."
              />
            </label>

            <label className="span-2">
              Konsekuensi
              <textarea
                name="consequences"
                rows={2}
                defaultValue={editing?.consequences || ''}
                placeholder="Dampak dari keputusan ini..."
              />
            </label>

            <label className="span-2">
              Status tindak lanjut
              <select
                name="status"
                defaultValue={editing?.status || 'pending'}
              >
                <option value="pending">Belum ditangani</option>
                <option value="in_progress">Sedang ditangani</option>
                <option value="completed">Selesai</option>
              </select>
            </label>

            <div className="span-2 modal-actions">
              <button
                type="button"
                className="btn btn-ghost"
                onClick={closeModal}
              >
                Batal
              </button>

              <button
                className="btn btn-primary"
                disabled={saving}
              >
                {saving
                  ? 'Menyimpan…'
                  : editing
                    ? 'Simpan Perubahan'
                    : 'Simpan Catatan'}
              </button>
            </div>

            {error && (
              <div className="inline-error span-2">
                {error}
              </div>
            )}
          </form>
        </Modal>
      )}
    </>
  )
}

export default NotesPage
