'use client'
import { useEffect, useState, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import * as XLSX from 'xlsx'
import { Copy, Check, Download } from 'lucide-react'
import { createClient } from '@/lib/supabase'
import { SessionUser, StockBoxRow } from '@/lib/types'
import { getSavedDarkMode, setSavedDarkMode, subscribeDarkMode } from '@/lib/theme'
import Navbar from '@/components/Navbar'

const supabase = createClient()

export default function DashboardPage() {
  const router = useRouter()

  const [user, setUser] = useState<SessionUser | null>(null)
  const [darkMode, setDarkMode] = useState(false)
  const [stocks, setStocks] = useState<StockBoxRow[]>([])
  const [pendingCount, setPendingCount] = useState(0)
  const [loading, setLoading] = useState(false)

  const [searchCol, setSearchCol] = useState('ALL')
  const [searchText, setSearchText] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [copiedId, setCopiedId] = useState<string | null>(null)

  const loadData = async () => {
    setLoading(true)
    const [{ data: sbData }, { count }] = await Promise.all([
      supabase
        .from('stock_box')
        .select('*')
        .order('lot_no', { ascending: true })
        .order('part_name', { ascending: true }),
      supabase
        .from('pending_transactions')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'PENDING'),
    ])

    if (sbData) setStocks(sbData as StockBoxRow[])
    setPendingCount(count || 0)
    setLoading(false)
  }

  useEffect(() => {
    setDarkMode(getSavedDarkMode())
    const unsubscribe = subscribeDarkMode(setDarkMode)

    const raw = localStorage.getItem('fifo_session_user')
    if (!raw) {
      router.push('/login')
      return unsubscribe
    }
    setUser(JSON.parse(raw))
    loadData()

    return unsubscribe
  }, [router])

  const stats = useMemo(() => {
    const totalBoxes = stocks.length
    const totalQty = stocks.reduce((acc, r) => acc + (r.qty_balance || 0), 0)
    const activeLocations = new Set(
      stocks.filter((r) => r.qty_balance > 0).map((r) => r.location_name)
    ).size
    return { totalBoxes, totalQty, activeLocations }
  }, [stocks])

  const filteredRows = useMemo(() => {
    return stocks.filter((row) => {
      if (statusFilter !== 'ALL' && row.status !== statusFilter) return false
      if (!searchText.trim()) return true
      const q = searchText.toLowerCase()
      if (searchCol === 'ALL') {
        return (
          row.part_name.toLowerCase().includes(q) ||
          (row.type_carton || '').toLowerCase().includes(q) ||
          row.lot_no.toLowerCase().includes(q) ||
          row.location_name.toLowerCase().includes(q)
        )
      }
      return String((row as any)[searchCol] || '')
        .toLowerCase()
        .includes(q)
    })
  }, [stocks, searchCol, searchText, statusFilter])

  const handleCopy = (val: string, id: string) => {
    navigator.clipboard.writeText(val)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 1200)
  }

  const handleExport = () => {
    const ws = XLSX.utils.json_to_sheet(
      filteredRows.map((r) => ({
        'CARTON PART NO.': r.part_name,
        TYPE_CARTONS: r.type_carton || '-',
        LOT: r.lot_no,
        LOCATION: r.location_name,
        QTY: r.qty_balance,
        STATUS: r.status,
      }))
    )
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'StockBox_FIFO')
    XLSX.writeFile(wb, `StockBox_FIFO_${new Date().toISOString().slice(0, 10)}.xlsx`)
  }

  const cardClass = `p-5 rounded-2xl border transition ${
    darkMode
      ? 'bg-slate-800/90 border-slate-700/80'
      : 'bg-white border-slate-200/80 shadow-2xs'
  }`

  const fieldClass = `px-3.5 py-2.5 rounded-xl border text-sm outline-none transition ${
    darkMode
      ? 'bg-slate-900/70 border-slate-700 text-slate-100 focus:border-sky-500'
      : 'bg-slate-50/80 border-slate-200 text-slate-800 focus:bg-white focus:border-sky-500'
  }`

  return (
    <div
      className={`min-h-screen transition-colors ${
        darkMode ? 'bg-slate-900 text-slate-100' : 'bg-[#f5f7fb] text-slate-800'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        <Navbar
          user={user}
          pendingCount={pendingCount}
          darkMode={darkMode}
          onToggleDark={() => setSavedDarkMode(!darkMode)}
          onRefresh={loadData}
          refreshing={loading}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <div className={cardClass}>
            <div className="flex justify-between items-center text-xs font-bold text-slate-400 mb-2">
              <span>TOTAL BOXES</span>
              <span className="w-2 h-2 rounded-full bg-sky-500" />
            </div>
            <div className="text-3xl font-extrabold mb-1">
              {stats.totalBoxes.toLocaleString()}
            </div>
            <div className={`text-xs ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
              จำนวนรายการกล่องในระบบ
            </div>
          </div>

          <div className={cardClass}>
            <div className="flex justify-between items-center text-xs font-bold text-slate-400 mb-2">
              <span>TOTAL QTY BALANCE</span>
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
            </div>
            <div className="text-3xl font-extrabold text-emerald-600 mb-1">
              {stats.totalQty.toLocaleString()}
            </div>
            <div className={`text-xs ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
              ยอดรวมจำนวนกล่องคงเหลือ
            </div>
          </div>

          <div className={cardClass}>
            <div className="flex justify-between items-center text-xs font-bold text-slate-400 mb-2">
              <span>ACTIVE LOCATIONS</span>
              <span className="w-2 h-2 rounded-full bg-indigo-500" />
            </div>
            <div className="text-3xl font-extrabold text-indigo-600 mb-1">
              {stats.activeLocations.toLocaleString()}
            </div>
            <div className={`text-xs ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
              ช่องจัดเก็บที่มีสต๊อกอยู่
            </div>
          </div>

          <div className={cardClass}>
            <div className="flex justify-between items-center text-xs font-bold text-slate-400 mb-2">
              <span>LAST SYNC</span>
              <span className="w-2 h-2 rounded-full bg-orange-500" />
            </div>
            <div className="text-3xl font-extrabold text-orange-500 mb-1">
              {pendingCount.toLocaleString()}
            </div>
            <div className={`text-xs ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
              รออนุมัติ
            </div>
          </div>
        </div>

        <div
          className={`p-4 sm:p-5 rounded-2xl border mb-5 flex flex-wrap items-center gap-3 ${
            darkMode
              ? 'bg-slate-800/90 border-slate-700/80'
              : 'bg-white border-slate-200/80 shadow-2xs'
          }`}
        >
          <select
            value={searchCol}
            onChange={(e) => setSearchCol(e.target.value)}
            className={`${fieldClass} font-medium`}
          >
            <option value="ALL">ALL COLUMNS</option>
            <option value="part_name">CARTON PART NO.</option>
            <option value="type_carton">TYPE_CARTONS</option>
            <option value="lot_no">LOT</option>
            <option value="location_name">LOCATION</option>
          </select>

          <input
            type="text"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="พิมพ์คำค้นหาตามคอลัมน์ที่เลือก..."
            className={`${fieldClass} flex-1 min-w-[220px]`}
          />

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className={`${fieldClass} font-medium`}
          >
            <option value="ALL">สถานะ: ทั้งหมด</option>
            <option value="พร้อมใช้">พร้อมใช้</option>
            <option value="หมด">หมด</option>
          </select>

          <div className="flex items-center gap-3 ml-auto">
            <span className="text-xs font-bold text-slate-400">
              SHOWING:{' '}
              <span className="px-2.5 py-1 rounded-lg bg-sky-100 text-sky-700">
                {filteredRows.length}
              </span>
            </span>
            <button
              type="button"
              onClick={handleExport}
              className="px-4 py-2.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 text-sm font-semibold flex items-center gap-1.5 transition cursor-pointer"
            >
              <Download size={16} /> Export Excel
            </button>
          </div>
        </div>

        <div
          className={`rounded-2xl border overflow-x-auto ${
            darkMode
              ? 'bg-slate-800/90 border-slate-700/80'
              : 'bg-white border-slate-200/80 shadow-2xs'
          }`}
        >
          <table className="w-full text-left border-collapse">
            <thead>
              <tr
                className={`text-xs font-bold uppercase border-b ${
                  darkMode
                    ? 'border-slate-700 text-slate-400 bg-slate-900/40'
                    : 'border-slate-200/70 text-slate-500 bg-slate-50/70'
                }`}
              >
                <th className="py-3.5 px-4">CARTON PART NO.</th>
                <th className="py-3.5 px-4">TYPE_CARTONS</th>
                <th className="py-3.5 px-4">LOT (FIFO)</th>
                <th className="py-3.5 px-4">LOCATION</th>
                <th className="py-3.5 px-4 text-right">QTY</th>
                <th className="py-3.5 px-4 text-center">STATUS</th>
              </tr>
            </thead>
            <tbody
              className={`divide-y text-sm ${
                darkMode ? 'divide-slate-700/70' : 'divide-slate-100'
              }`}
            >
              {filteredRows.map((row) => (
                <tr
                  key={row.stock_box_id}
                  className={darkMode ? 'hover:bg-slate-700/35' : 'hover:bg-slate-50/80'}
                >
                  <td className="py-3.5 px-4 font-bold">
                    <div className="flex items-center gap-2">
                      <span>{row.part_name}</span>
                      <button
                        type="button"
                        onClick={() => handleCopy(row.part_name, row.stock_box_id)}
                        className={`px-2 py-0.5 text-xs font-medium border rounded-md flex items-center gap-1 transition cursor-pointer ${
                          darkMode
                            ? 'border-slate-600 text-slate-300 hover:bg-slate-700'
                            : 'border-slate-200 text-slate-500 hover:bg-slate-100'
                        }`}
                      >
                        {copiedId === row.stock_box_id ? (
                          <Check size={12} className="text-emerald-600" />
                        ) : (
                          <Copy size={12} />
                        )}
                        Copy
                      </button>
                    </div>
                  </td>
                  <td className={`py-3.5 px-4 ${darkMode ? 'text-slate-300' : 'text-slate-600'}`}>
                    {row.type_carton || '-'}
                  </td>
                  <td className="py-3.5 px-4 font-mono">{row.lot_no}</td>
                  <td className="py-3.5 px-4">
                    <span className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 font-semibold text-xs border border-indigo-100">
                      {row.location_name}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right font-bold">
                    {row.qty_balance.toLocaleString()}
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-semibold border ${
                        row.status === 'พร้อมใช้'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-slate-100 text-slate-500 border-slate-200'
                      }`}
                    >
                      {row.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}