import { useEffect, useState } from 'react'
import { CalendarDays, ArrowDownRight, ArrowUpRight, BarChart3, CircleDollarSign, Pencil, Plus, Trash2, Wallet } from 'lucide-react'
import { requireSupabase } from '../../lib/supabase'
import { rupiah, dateLabel } from '../../lib/format'
import type { SportEvent, BudgetTransaction } from '../../types'
import useTransactions from '../../hooks/useTransactions'
import Modal from '../../components/Modal'
import Stat from '../../components/Stat'
function BudgetPage() {
  const { rows, loading, error, load, setError } = useTransactions()

  const [modal, setModal] = useState(false)
  const [saving, setSaving] = useState(false)
  const [events, setEvents] = useState<SportEvent[]>([])
  const [editing, setEditing] = useState<BudgetTransaction | null>(null)
  const [selectedEventId, setSelectedEventId] = useState('all')

  // Ambil daftar event
  useEffect(() => {
    async function fetchEvents() {
      const { data, error } = await requireSupabase()
        .from('events')
        .select('id,name')
        .order('created_at', { ascending: false })

      if (error) {
        setError(error.message)
        return
      }

      setEvents((data || []) as SportEvent[])
    }

    fetchEvents()
  }, [])

  // Filter transaksi berdasarkan event yang dipilih
  const filteredRows = selectedEventId === 'all'
    ? rows
    : rows.filter(row => row.event_id === selectedEventId)

  // Hitung ringkasan berdasarkan transaksi hasil filter
  const income = filteredRows
    .filter(r => r.type === 'income')
    .reduce((s, r) => s + Number(r.amount), 0)

  const expense = filteredRows
    .filter(r => r.type === 'expense')
    .reduce((s, r) => s + Number(r.amount), 0)

  const selectedEvent = events.find(e => e.id === selectedEventId)

  function openAdd() {
    setEditing(null)
    setError('')
    setModal(true)
  }

  function openEdit(row: BudgetTransaction) {
    setEditing(row)
    setError('')
    setModal(true)
  }

  function closeModal() {
    setModal(false)
    setEditing(null)
    setError('')
  }

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSaving(true)
    setError('')

    const f = new FormData(e.currentTarget)

    const payload = {
      event_id: f.get('event_id'),
      name: f.get('name'),
      type: f.get('type'),
      amount: Number(f.get('amount')),
      description: f.get('description') || null,
      transaction_date: f.get('date'),
    }

    try {
      const db = requireSupabase()

      if (editing) {
        const { error } = await db
          .from('budget_transactions')
          .update(payload)
          .eq('id', editing.id)

        if (error) throw error
      } else {
        const { error } = await db
          .from('budget_transactions')
          .insert(payload)

        if (error) throw error
      }

      // Tampilkan event yang baru saja disimpan
      setSelectedEventId(String(payload.event_id))

      closeModal()
      await load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal menyimpan transaksi')
    } finally {
      setSaving(false)
    }
  }

  async function remove(row: BudgetTransaction) {
    const confirmed = window.confirm(
      `Yakin ingin menghapus transaksi "${row.name}"?`
    )

    if (!confirmed) return

    setError('')

    try {
      const { error } = await requireSupabase()
        .from('budget_transactions')
        .delete()
        .eq('id', row.id)

      if (error) throw error

      await load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal menghapus transaksi')
    }
  }

  return (
    <>
      <div className="welcome-row">
        <div>
          <span className="eyebrow">FINANCIAL MANAGEMENT</span>
          <h1>Anggaran</h1>
          <p>Kelola pemasukan dan pengeluaran setiap event.</p>
        </div>

        <button
          className="btn btn-primary"
          onClick={openAdd}
          disabled={events.length === 0}
        >
          <Plus size={17} /> Tambah Transaksi
        </button>
      </div>

      {error && <div className="alert-error">{error}</div>}

      {/* Filter Event */}
      <section className="panel budget-filter">
        <div className="panel-head">
          <div>
            <h3>Pilih Event</h3>
            <p>Tentukan event yang ingin kamu lihat anggarannya.</p>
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

      {/* Ringkasan Anggaran */}
      <div className="stat-grid">
        <Stat
          icon={<ArrowUpRight />}
          label="Total Pemasukan"
          value={loading ? '—' : rupiah(income)}
          hint="Berdasarkan event terpilih"
        />

        <Stat
          icon={<ArrowDownRight />}
          label="Total Pengeluaran"
          value={loading ? '—' : rupiah(expense)}
          hint="Berdasarkan event terpilih"
          positive={false}
        />

        <Stat
          icon={<CircleDollarSign />}
          label="Surplus / Defisit"
          value={loading ? '—' : rupiah(income - expense)}
          hint="Pemasukan dikurangi pengeluaran"
          positive={income >= expense}
        />

        <Stat
          icon={<BarChart3 />}
          label="Penggunaan Anggaran"
          value={
            loading
              ? '—'
              : income
                ? `${Math.round(expense / income * 100)}%`
                : '—'
          }
          hint="Pengeluaran / pemasukan"
        />
      </div>

      {/* Tabel Transaksi */}
      <section className="panel">
        <div className="panel-head">
          <div>
            <h3>Transaksi Anggaran</h3>
            <p>
              {selectedEvent
                ? `Daftar transaksi ${selectedEvent.name}`
                : 'Daftar transaksi dari seluruh event'}
            </p>
          </div>
          <span className="status status-published">
            {filteredRows.length} Transaksi
          </span>
        </div>

        {loading ? (
          <div className="empty-state">Memuat transaksi…</div>
        ) : filteredRows.length === 0 ? (
          <div className="empty-state">
            <Wallet size={28} />
            <b>Belum ada transaksi</b>
            <span>
              {selectedEvent
                ? `Belum ada transaksi anggaran untuk ${selectedEvent.name}.`
                : 'Belum ada transaksi anggaran di seluruh event.'}
            </span>
            {events.length > 0 && (
              <button className="btn btn-primary" onClick={openAdd}>
                <Plus size={16} /> Tambah Transaksi
              </button>
            )}
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Transaksi</th>
                  <th>Event</th>
                  <th>Tanggal</th>
                  <th>Jenis</th>
                  <th>Nominal</th>
                  <th>Aksi</th>
                </tr>
              </thead>

              <tbody>
                {filteredRows.map(row => (
                  <tr key={row.id}>
                    <td>
                      <b>{row.name}</b>
                      <small>{row.description}</small>
                    </td>

                    <td>
                      {events.find(e => e.id === row.event_id)?.name || 'Event'}
                    </td>

                    <td>{dateLabel(row.transaction_date)}</td>

                    <td>
                      <span className={
                        row.type === 'income'
                          ? 'text-positive'
                          : 'text-negative'
                      }>
                        {row.type === 'income' ? 'Pemasukan' : 'Pengeluaran'}
                      </span>
                    </td>

                    <td>
                      <b>{rupiah(Number(row.amount))}</b>
                    </td>

                    <td>
                      <div className="action-group">
                        <button
                          type="button"
                          className="action-btn action-edit"
                          title="Edit transaksi"
                          onClick={() => openEdit(row)}
                        >
                          <Pencil size={15} />
                          <span>Edit</span>
                        </button>

                        <button
                          type="button"
                          className="action-btn action-delete"
                          title="Hapus transaksi"
                          onClick={() => remove(row)}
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

      {/* Modal Tambah dan Edit */}
      {modal && (
        <Modal
          title={editing ? 'Edit Transaksi' : 'Tambah Transaksi'}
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
                <option value="" disabled>Pilih event</option>
                {events.map(event => (
                  <option key={event.id} value={event.id}>
                    {event.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="span-2">
              Nama transaksi
              <input
                name="name"
                required
                defaultValue={editing?.name || ''}
                placeholder="Contoh: Sponsor utama"
              />
            </label>

            <label>
              Jenis
              <select
                name="type"
                defaultValue={editing?.type || 'income'}
              >
                <option value="income">Pemasukan</option>
                <option value="expense">Pengeluaran</option>
              </select>
            </label>

            <label>
              Nominal (Rp)
              <input
                name="amount"
                type="number"
                min="1"
                required
                defaultValue={editing?.amount ?? ''}
              />
            </label>

            <label>
              Tanggal
              <input
                name="date"
                type="date"
                required
                defaultValue={
                  editing?.transaction_date ||
                  new Date().toISOString().slice(0, 10)
                }
              />
            </label>

            <label>
              Keterangan
              <input
                name="description"
                defaultValue={editing?.description || ''}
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
                className="btn btn-primary"
                disabled={saving}
              >
                {saving
                  ? 'Menyimpan…'
                  : editing
                    ? 'Simpan Perubahan'
                    : 'Simpan Transaksi'}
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

export default BudgetPage
