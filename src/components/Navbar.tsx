'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  Package, Moon, Sun, RefreshCw, ArrowDownToLine,
  ArrowUpFromLine, ArrowLeftRight, MapPin, ClipboardCheck,
  LogOut, ShieldCheck, User
} from 'lucide-react'
import { SessionUser } from '@/lib/types'

interface NavbarProps {
  user: SessionUser | null
  pendingCount?: number
  darkMode: boolean
  onToggleDark: () => void
  onRefresh?: () => void
  refreshing?: boolean
}

export default function Navbar({
  user,
  pendingCount = 0,
  darkMode,
  onToggleDark,
  onRefresh,
  refreshing = false,
}: NavbarProps) {
  const pathname = usePathname()
  const router = useRouter()

  const isAdmin = user?.role === 'admin'

  const handleLogout = () => {
    localStorage.removeItem('fifo_session_user')
    router.push('/login')
  }

  const navItemClass = (href: string, activeBg = 'bg-sky-600 text-white') => {
    const active = pathname === href
    if (active) return `px-3.5 py-2 rounded-xl text-sm font-semibold flex items-center gap-1.5 shrink-0 shadow-xs ${activeBg}`
    return `px-3.5 py-2 rounded-xl text-sm font-medium flex items-center gap-1.5 shrink-0 border transition ${
      darkMode
        ? 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700'
        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
    }`
  }

  return (
    <header className="mb-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-sky-600 text-white flex items-center justify-center shadow">
            <Package size={24} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xl font-extrabold tracking-tight">
                STOCK BOX <span className="text-sky-500">OS</span>
              </span>
              <span className="px-2 py-0.5 text-[11px] font-bold rounded-full bg-emerald-100 text-emerald-700 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                LIVE FIFO
              </span>
            </div>
            <p className="text-xs text-slate-500">ระบบจัดการคลังสินค้า & สต๊อกกล่องเปล่าแบบเรียลไทม์</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {user && (
            <span
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 ${
                isAdmin ? 'bg-purple-100 text-purple-700' : 'bg-sky-100 text-sky-700'
              }`}
            >
              {isAdmin ? <ShieldCheck size={15} /> : <User size={15} />}
              {user.display_name} ({user.username}) • {user.role.toUpperCase()}
            </span>
          )}
          <button
            onClick={handleLogout}
            className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-rose-50 text-rose-600 hover:bg-rose-100 flex items-center gap-1"
          >
            <LogOut size={15} /> ออกจากระบบ
          </button>
        </div>
      </div>

      {/* Tab Bar (ไม่มีแท็บจัดการสต๊อก + รองรับ Horizontal Scroll บนมือถือ Web App) */}
      <nav className="flex items-center gap-2 overflow-x-auto pb-2">
        <button
          onClick={onToggleDark}
          className={`px-3.5 py-2 rounded-xl text-sm font-medium flex items-center gap-1.5 shrink-0 border ${
            darkMode
              ? 'bg-slate-800 border-slate-700 text-amber-300'
              : 'bg-white border-slate-200 text-slate-700'
          }`}
        >
          {darkMode ? <Sun size={16} /> : <Moon size={16} className="text-amber-500" />}
          {darkMode ? 'โหมดสว่าง' : 'โหมดมืด'}
        </button>

        <Link href="/dashboard" className={navItemClass('/dashboard', 'bg-emerald-100 text-emerald-800 border-emerald-300')}>
          สต๊อกคงเหลือ
        </Link>

        <Link href="/receive" className={navItemClass('/receive', 'bg-sky-600 text-white')}>
          <ArrowDownToLine size={16} /> รับกล่องเข้าคลัง
        </Link>

        <Link href="/issue" className={navItemClass('/issue', 'bg-amber-600 text-white')}>
          <ArrowUpFromLine size={16} /> เบิกใช้กล่อง
        </Link>

        <Link href="/move" className={navItemClass('/move', 'bg-indigo-600 text-white')}>
          <ArrowLeftRight size={16} /> ย้ายตำแหน่ง
        </Link>

        <Link href="/locations" className={navItemClass('/locations', 'bg-purple-600 text-white')}>
          <MapPin size={16} /> ผัง Location
        </Link>

        {isAdmin && (
          <Link href="/approvals" className={navItemClass('/approvals', 'bg-rose-600 text-white')}>
            <ClipboardCheck size={16} /> ตรวจสอบ & บันทึก
            {pendingCount > 0 && (
              <span className="px-2 py-0.5 text-xs rounded-full bg-rose-100 text-rose-700 font-extrabold">
                {pendingCount}
              </span>
            )}
          </Link>
        )}

        {onRefresh && (
          <button
            onClick={onRefresh}
            className="px-3.5 py-2 rounded-xl text-sm font-semibold bg-sky-600 hover:bg-sky-700 text-white flex items-center gap-1.5 shrink-0 ml-auto"
          >
            <RefreshCw size={15} className={refreshing ? 'animate-spin' : ''} /> รีเฟรช
          </button>
        )}
      </nav>
    </header>
  )
}