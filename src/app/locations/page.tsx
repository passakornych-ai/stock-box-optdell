'use client'
import { useEffect, useState, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'
import { SessionUser, StockBoxRow } from '@/lib/types'
import Navbar from '@/components/Navbar'

const supabase = createClient()

export default function LocationsPage() {
  const router = useRouter()

  const [user, setUser] = useState<SessionUser | null>(null)
  const [darkMode, setDarkMode] = useState(false)
  const [stocks, setStocks] = useState<StockBoxRow[]>([])
  const [filterLoc, setFilterLoc] = useState('')

  useEffect(() => {
    const raw = localStorage.getItem('fifo_session_user')
    if (!raw) {
      router.push('/login')
      return
    }
    setUser(JSON.parse(raw))

    supabase
      .from('stock_box')
      .select('*')
      .gt('qty_balance', 0)
      .order('location_name', { ascending: true })
      .then(({ data }) => {
        if (data) setStocks(data as StockBoxRow[])
      })
  }, [])

  const grouped = useMemo(() => {
    const map = new Map<string, StockBoxRow[]>()
    stocks.forEach((s) => {
      if (filterLoc && !s.location_name.toLowerCase().includes(filterLoc.toLowerCase())) return
      const arr = map.get(s.location_name) || []
      arr.push(s)
      map.set(s.location_name, arr)
    })
    return Array.from(map.entries())
  }, [stocks, filterLoc])

  return (
    <div
      className={`min-h-screen transition-colors ${
        darkMode ? 'bg-slate-900 text-slate-100' : 'bg-[#f5f7fb] text-slate-800'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        <Navbar user={user} darkMode={darkMode} onToggleDark={() => setDarkMode(!darkMode)} />

        <div className="mb-5 flex items-center justify-between gap-3 flex-wrap">
          <h1 className="text-lg font-bold">
            ผัง Location ที่มีสต๊อกคงเหลือ ({grouped.length} ช่อง)
          </h1>
          <input
            type="text"
            value={filterLoc}
            onChange={(e) => setFilterLoc(e.target.value)}
            placeholder="ค้นหา Location เช่น TA202/2..."
            className={`px-4 py-2.5 rounded-xl border text-sm outline-none transition ${
              darkMode
                ? 'bg-slate-800 border-slate-700 text-slate-100 focus:border-purple-500'
                : 'bg-white border-slate-200 text-slate-800 focus:border-purple-500'
            }`}
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5">
          {grouped.map(([loc, items]) => {
            const sumQty = items.reduce((a, b) => a + b.qty_balance, 0)
            return (
              <div
                key={loc}
                className={`p-4 rounded-2xl border transition ${
                  darkMode
                    ? 'bg-slate-800/90 border-slate-700/80'
                    : 'bg-white border-slate-200/80 shadow-2xs'
                }`}
              >
                <div className="font-extrabold text-indigo-600 text-base mb-1">{loc}</div>
                <div className={`text-xs mb-2.5 ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                  รวม {sumQty.toLocaleString()} กล่อง
                </div>
                <div className="space-y-1.5">
                  {items.map((it) => (
                    <div
                      key={it.stock_box_id}
                      className={`text-xs px-2.5 py-1 rounded-lg flex justify-between items-center ${
                        darkMode ? 'bg-slate-900/70 text-slate-200' : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      <span className="truncate font-semibold">{it.part_name}</span>
                      <span className="font-bold ml-2">{it.qty_balance}</span>
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}