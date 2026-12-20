import { useEffect, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Activity, CalendarDays, Eye, Pencil, Plus, Trash2 } from 'lucide-react'
import { requireSupabase } from '../../lib/supabase'
import { rupiah, dateLabel } from '../../lib/format'
import type { SportEvent } from '../../types'
import Modal from '../../components/Modal'
import Status from '../../components/Status'

function EventsPage() {
  const [events, setEvents] = useState<SportEvent[]>([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(false)
  const [editing, setEditing] = useState<SportEvent | null>(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [imagePreview, setImagePreview] = useState<string | null>(null)

  async function load() {
    setLoading(true)
    try {
      const { data, error } = await requireSupabase()
        .from('events')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) throw error
      setEvents((data || []) as SportEvent[])
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal memuat event')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  function openAdd() {
    setEditing(null)
    setImagePreview(null)
    setError('')
    setModal(true)
  }

  function openEdit(event: SportEvent) {
    setEditing(event)
    setImagePreview(event.image_url || null)
    setError('')
    setModal(true)
  }

  function closeModal() {
    setModal(false)
    setEditing(null)
    setImagePreview(null)
    setError('')
  }

  function handleImageChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]

    if (!file) {
      setImagePreview(editing?.image_url || null)
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      setError('Ukuran foto maksimal 5 MB.')
      e.target.value = ''
      setImagePreview(editing?.image_url || null)
      return
    }

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Format foto harus JPG, PNG, atau WEBP.')
      e.target.value = ''
      setImagePreview(editing?.image_url || null)
      return
    }

    setError('')

    const reader = new FileReader()
    reader.onload = () => {
      setImagePreview(reader.result as string)
    }
    reader.readAsDataURL(file)
  }


  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSaving(true)
    setError('')

    const f = new FormData(e.currentTarget)
    const imageFile = f.get('image') as File

    const payload = {
      name: String(f.get('name') || ''),
      description: String(f.get('description') || ''),
      event_date: f.get('event_date') || null,
      location: String(f.get('location') || ''),
      organizer: String(f.get('organizer') || ''),
      target_participants: Number(f.get('target')),
      estimated_participants: Number(f.get('estimate')),
      capacity: f.get('capacity')
        ? Number(f.get('capacity'))
        : null,
      ticket_price: Number(f.get('ticket_price') || 0),
    }

    try {
      const db = requireSupabase()
      let eventId = editing?.id


      // Upload foto jika panitia memilih gambar
      if (imageFile && imageFile.size > 0 && eventId) {
        const extension =
          imageFile.name.split('.').pop()?.toLowerCase() || 'jpg'

        const filePath = `${eventId}/${Date.now()}.${extension}`

        // Tahap 1: Upload foto ke Storage
        const { data: uploadData, error: uploadError } = await db.storage
          .from('event-images')
          .upload(filePath, imageFile, {
            cacheControl: '3600',
            upsert: false,
            contentType: imageFile.type,
          })

        if (uploadError) {
          console.error('GAGAL UPLOAD STORAGE:', uploadError)
          throw new Error(
            `UPLOAD STORAGE GAGAL: ${uploadError.message}`
          )
        }

        console.log('UPLOAD BERHASIL:', uploadData)

        // Tahap 2: Ambil URL foto
        const { data: publicUrl } = db.storage
          .from('event-images')
          .getPublicUrl(filePath)

        // Tahap 3: Simpan URL foto ke tabel events
        const { data: updatedEvent, error: imageError } = await db
          .from('events')
          .update({
            image_url: publicUrl.publicUrl,
          })
          .eq('id', eventId)
          .select()
          .single()

        if (imageError) {
          console.error('GAGAL UPDATE IMAGE_URL:', imageError)
          throw new Error(
            `UPDATE IMAGE_URL GAGAL: ${imageError.message}`
          )
        }

        console.log('IMAGE URL BERHASIL DISIMPAN:', updatedEvent)
      }


      if (editing) {
        const { error } = await db
          .from('events')
          .update(payload)
          .eq('id', editing.id)

        if (error) throw error
      } else {
        const { data: userData, error: userError } =
          await db.auth.getUser()

        if (userError) throw userError
        if (!userData.user) throw new Error('Silakan login kembali.')

        const { data, error } = await db
          .from('events')
          .insert({
            ...payload,
            status: 'draft',
            created_by: userData.user.id,
          })
          .select()
          .single()

        if (error) throw error

        eventId = data.id

        const { error: memberError } = await db
          .from('event_members')
          .insert({
            event_id: data.id,
            user_id: userData.user.id,
          })

        if (memberError) throw memberError
      }

      // Upload foto jika panitia memilih gambar
      if (imageFile && imageFile.size > 0 && eventId) {
        const extension = imageFile.name.split('.').pop()?.toLowerCase() || 'jpg'
        const filePath = `${eventId}/${Date.now()}.${extension}`

        const { error: uploadError } = await db.storage
          .from('event-images')
          .upload(filePath, imageFile, {
            cacheControl: '3600',
            upsert: true,
            contentType: imageFile.type,
          })

        if (uploadError) throw uploadError

        const { data: publicUrl } = db.storage
          .from('event-images')
          .getPublicUrl(filePath)

        const { error: imageError } = await db
          .from('events')
          .update({
            image_url: publicUrl.publicUrl,
          })
          .eq('id', eventId)

        if (imageError) throw imageError
      }

      closeModal()
      await load()
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : 'Gagal menyimpan event'
      )
    } finally {
      setSaving(false)
    }
  }


  async function removeEvent(event: SportEvent) {
    const confirmed = window.confirm(
      `Yakin ingin menghapus event "${event.name}"?\n\nEvent yang memiliki transaksi, skenario, atau catatan keputusan tidak bisa dihapus.`
    )

    if (!confirmed) return

    setError('')

    try {
      const db = requireSupabase()

      // Periksa data yang masih terhubung dengan event
      const checks = await Promise.all([
        db.from('budget_transactions')
          .select('id', { count: 'exact', head: true })
          .eq('event_id', event.id),

        db.from('scenarios')
          .select('id', { count: 'exact', head: true })
          .eq('event_id', event.id),

        db.from('decision_notes')
          .select('id', { count: 'exact', head: true })
          .eq('event_id', event.id),
      ])

      const checkError = checks.find(result => result.error)
      if (checkError?.error) throw checkError.error

      const hasRelatedData = checks.some(
        result => (result.count || 0) > 0
      )

      if (hasRelatedData) {
        throw new Error(
          'Event tidak bisa dihapus karena masih memiliki transaksi anggaran, skenario, atau catatan keputusan. Hapus atau pindahkan data terkait terlebih dahulu.'
        )
      }

      // Hapus keanggotaan event
      const { error: memberError } = await db
        .from('event_members')
        .delete()
        .eq('event_id', event.id)

      if (memberError) throw memberError

      // Hapus event
      const { error } = await db
        .from('events')
        .delete()
        .eq('id', event.id)

      if (error) throw error

      await load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal menghapus event')
    }
  }

  return (
    <>
      <div className="welcome-row">
        <div>
          <span className="eyebrow">EVENT MANAGEMENT</span>
          <h1>Event Saya</h1>
          <p>Kelola event dan anggota panitia dalam satu tempat.</p>
        </div>

        <button className="btn btn-primary" onClick={openAdd}>
          <Plus size={17} /> Buat Event
        </button>
      </div>

      {error && <div className="alert-error">{error}</div>}

      <section className="panel">
        {loading ? (
          <div className="empty-state">Memuat data…</div>
        ) : events.length === 0 ? (
          <div className="empty-state">
            <CalendarDays size={30} />
            <b>Belum ada event</b>
            <span>Mulai dengan membuat event olahraga pertama kamu.</span>
            <button className="btn btn-primary" onClick={openAdd}>
              <Plus size={16} /> Buat Event
            </button>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Nama Event</th>
                  <th>Tanggal</th>
                  <th>Lokasi</th>
                  <th>Harga Tiket</th>
                  <th>Peserta</th>
                  <th>Status</th>
                  <th>Aksi</th>
                </tr>
              </thead>

              <tbody>
                {events.map(event => (
                  <tr key={event.id}>
                    <td>
                      <div className="event-table-info">
                        {event.image_url ? (
                          <img
                            src={event.image_url}
                            alt={event.name}
                            className="event-thumbnail"
                          />
                        ) : (
                          <div className="event-thumbnail-placeholder">
                            <Activity size={20} />
                          </div>
                        )}

                        <div>
                          <b>{event.name}</b>
                          <small>{event.organizer || 'Penyelenggara'}</small>
                        </div>
                      </div>
                    </td>
                      <td>{dateLabel(event.event_date)}</td>
                      <td>{event.location || '—'}</td>
                      <td>
                        {Number(event.ticket_price || 0) > 0
                          ? rupiah(Number(event.ticket_price))
                          : 'Gratis'}
                      </td>
                      <td>
                        {event.estimated_participants} / {event.capacity ?? '—'}
                      </td>
                    <td>
                      <Status status={event.status} />
                    </td>
                    <td>
                      <div className="action-group">
                        <Link
                          to={`/app/events/${event.id}`}
                          className="action-btn action-detail"
                          title="Lihat detail event"
                        >
                          <Eye size={15} />
                          <span>Detail</span>
                        </Link>

                        <button
                          type="button"
                          className="action-btn action-edit"
                          title="Edit event"
                          onClick={() => openEdit(event)}
                        >
                          <Pencil size={15} />
                          <span>Edit</span>
                        </button>

                        <button
                          type="button"
                          className="action-btn action-delete"
                          title="Hapus event"
                          onClick={() => removeEvent(event)}
                        >
                          <Trash2 size={15} />
                          <span>Hapus</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {modal && (
        <Modal
          title={editing ? 'Edit Event' : 'Buat Event Baru'}
          onClose={closeModal}
        >
          <form className="form-grid" onSubmit={save}>
            <label className="span-2">
              Foto Event

              <input
                type="file"
                name="image"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleImageChange}
              />

              <small>
                Format JPG, PNG, atau WEBP. Maksimal 5 MB.
                {editing?.image_url
                  ? ' Pilih foto baru jika ingin mengganti foto sebelumnya.'
                  : ''}
              </small>

              {imagePreview && (
                <div className="image-preview-wrapper">
                  <img
                    src={imagePreview}
                    alt="Preview foto event"
                    className="image-preview"
                  />
                  <span>Preview foto event</span>
                </div>
              )}
            </label>
            <label className="span-2">
              Nama event
              <input
                name="name"
                required
                defaultValue={editing?.name || ''}
                placeholder="Contoh: Sport Festival 2027"
              />
            </label>

            <label className="span-2">
              Deskripsi
              <textarea
                name="description"
                rows={3}
                defaultValue={editing?.description || ''}
                placeholder="Ceritakan event kamu…"
              />
            </label>

            <label>
              Tanggal
              <input
                name="event_date"
                type="date"
                defaultValue={editing?.event_date || ''}
              />
            </label>

            <label>
              Lokasi
              <input
                name="location"
                defaultValue={editing?.location || ''}
                placeholder="Lokasi event"
              />
            </label>
            <label>
              Harga Tiket (Rp)
              <input
                name="ticket_price"
                type="number"
                min="0"
                step="1000"
                defaultValue={editing?.ticket_price ?? 0}
                placeholder="Contoh: 50000"
                required
              />
            </label>
            <label>
              Penyelenggara
              <input
                name="organizer"
                defaultValue={editing?.organizer || ''}
                placeholder="Nama organisasi"
              />
            </label>

            <label>
              Target peserta
              <input
                name="target"
                type="number"
                min="0"
                defaultValue={editing?.target_participants ?? 100}
                required
              />
            </label>

            <label>
              Estimasi peserta
              <input
                name="estimate"
                type="number"
                min="0"
                defaultValue={editing?.estimated_participants ?? 100}
                required
              />
            </label>

            <label>
              Kapasitas maksimal
              <input
                name="capacity"
                type="number"
                min="1"
                defaultValue={editing?.capacity ?? ''}
                placeholder="Opsional"
              />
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
                disabled={saving}
                className="btn btn-primary"
              >
                {saving
                  ? 'Menyimpan…'
                  : editing
                    ? 'Simpan Perubahan'
                    : 'Simpan Event'}
              </button>
            </div>

            {error && (
              <div className="inline-error span-2">{error}</div>
            )}
          </form>
        </Modal>
      )}
    </>
  )
}

export default EventsPage
