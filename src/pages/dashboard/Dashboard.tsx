import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Activity, ArrowDownRight, ArrowUpRight, CalendarDays, CircleDollarSign, Plus, Wallet } from 'lucide-react'
import { requireSupabase } from '../../lib/supabase'
import { rupiah, dateLabel } from '../../lib/format'
import type { SportEvent, BudgetTransaction } from '../../types'
import Stat from '../../components/Stat'
import Status from '../../components/Status'
function Dashboard() {
  const [events, setEvents] = useState<SportEvent[]>([])
  const [transactions, setTransactions] = useState<BudgetTransaction[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Mengambil data dashboard dari Supabase
  useEffect(() => {
    let isMounted = true

    async function fetchDashboardData() {
      try {
        setLoading(true)
        setError('')

        const db = requireSupabase()

        const [
          { data: eventData, error: eventError },
          { data: transactionData, error: transactionError }
        ] = await Promise.all([
          db
            .from('events')
            .select('*')
            .order('created_at', { ascending: false })
            .limit(5),

          db
            .from('budget_transactions')
            .select('*')
        ])

        if (eventError) throw eventError
        if (transactionError) throw transactionError

        if (!isMounted) return

        setEvents((eventData || []) as SportEvent[])
        setTransactions((transactionData || []) as BudgetTransaction[])
      } catch (err) {
        if (!isMounted) return

        setError(
          err instanceof Error
            ? err.message
            : 'Gagal memuat data dashboard.'
        )
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    fetchDashboardData()

    return () => {
      isMounted = false
    }
  }, [])

  // Menghitung total pemasukan dan pengeluaran
  const income = transactions
    .filter(transaction => transaction.type === 'income')
    .reduce((total, transaction) => total + Number(transaction.amount || 0), 0)

  const expense = transactions
    .filter(transaction => transaction.type === 'expense')
    .reduce((total, transaction) => total + Number(transaction.amount || 0), 0)

  const balance = income - expense

  // Persentase pengeluaran terhadap pemasukan
  const expensePercentage = income > 0
    ? Math.min(100, (expense / income) * 100)
    : 0

  return (
    <>
      {/* HEADER DASHBOARD */}
      <div className="welcome-row">
        <div>
          <span className="eyebrow">OVERVIEW</span>
          <h1>Dashboard</h1>
          <p>
            Pantau kondisi dan perencanaan event olahraga kamu.
          </p>
        </div>

        <Link
          to="/app/events"
          className="btn btn-primary"
        >
          <Plus size={17} />
          Buat Event
        </Link>
      </div>

      {/* ERROR MESSAGE */}
      {error && (
        <div className="alert-error">
          {error}
        </div>
      )}

      {/* STATISTICS */}
      <div className="stat-grid">
        <Stat
          icon={<CalendarDays />}
          label="Total Event"
          value={loading ? '—' : String(events.length)}
          hint="5 event terbaru"
        />

        <Stat
          icon={<ArrowUpRight />}
          label="Total Pemasukan"
          value={loading ? '—' : rupiah(income)}
          hint="Dari seluruh transaksi"
        />

        <Stat
          icon={<ArrowDownRight />}
          label="Total Pengeluaran"
          value={loading ? '—' : rupiah(expense)}
          hint="Dari seluruh transaksi"
        />

        <Stat
          icon={<CircleDollarSign />}
          label="Surplus / Defisit"
          value={loading ? '—' : rupiah(balance)}
          hint="Pemasukan dikurangi pengeluaran"
          positive={balance >= 0}
        />
      </div>

      {/* MAIN CONTENT */}
      <div className="content-grid">

        {/* LATEST EVENTS */}
        <section className="panel">
          <div className="panel-head">
            <div>
              <h3>Event Terbaru</h3>
              <p>Event yang kamu kelola</p>
            </div>

            <Link
              to="/app/events"
              className="text-link"
            >
              Lihat semua →
            </Link>
          </div>

          {loading ? (
            <div className="empty-state">
              Memuat event...
            </div>
          ) : events.length === 0 ? (
            <div className="empty-state">
              <CalendarDays size={28} />

              <b>Belum ada event</b>

              <span>
                Buat event pertama untuk mulai menyusun anggaran.
              </span>

              <Link
                to="/app/events"
                className="btn btn-outline"
              >
                <Plus size={16} />
                Buat Event
              </Link>
            </div>
          ) : (
            <div className="event-list">
              {events.map(event => (
                <Link
                  to={`/app/events/${event.id}`}
                  className="event-row"
                  key={event.id}
                >
                  {/* EVENT IMAGE */}
                  <div className="dashboard-event-image">
                    {event.image_url ? (
                      <img
                        src={event.image_url}
                        alt={event.name}
                        loading="lazy"
                        onError={e => {
                          e.currentTarget.style.display = 'none'
                        }}
                      />
                    ) : (
                      <div className="dashboard-event-placeholder">
                        <Activity size={22} />
                      </div>
                    )}
                  </div>

                  {/* EVENT INFORMATION */}
                  <div className="event-info">
                    <b>{event.name}</b>

                    <small>
                      {event.location || 'Lokasi belum ditentukan'}
                      {' · '}
                      {dateLabel(event.event_date)}
                    </small>
                  </div>

                  {/* EVENT STATUS */}
                  <Status status={event.status} />
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* FINANCIAL SUMMARY */}
        <section className="panel insight-panel">
          <div className="panel-head">
            <div>
              <h3>Ringkasan Finansial</h3>
              <p>Seluruh transaksi tersimpan</p>
            </div>

            <Wallet size={19} />
          </div>

          <div className="insight-balance">
            {loading ? '—' : rupiah(balance)}
          </div>

          <span className="financial-label">
            {balance >= 0 ? 'Surplus keuangan' : 'Defisit keuangan'}
          </span>

          {/* FINANCIAL PROGRESS */}
          <div className="balance-bar">
            <i
              style={{
                width: `${loading ? 0 : expensePercentage}%`
              }}
            />
          </div>

          <div className="balance-legend">
            <span>
              <i className="dot-blue" />
              Pemasukan
            </span>

            <b>
              {loading ? '—' : rupiah(income)}
            </b>
          </div>

          <div className="balance-legend">
            <span>
              <i className="dot-gold" />
              Pengeluaran
            </span>

            <b>
              {loading ? '—' : rupiah(expense)}
            </b>
          </div>

          <Link
            to="/app/budget"
            className="btn btn-outline btn-full"
          >
            Kelola Anggaran
          </Link>
        </section>
      </div>
    </>
  )
}

export default Dashboard
