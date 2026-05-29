import { useState, useRef, useEffect } from 'react'
import { ListTodo, Trophy, LogOut, Settings, PartyPopper } from 'lucide-react'
import confetti from 'canvas-confetti'

interface TodoHeaderProps {
  completedCount: number
  totalCount: number
  progressPercentage: number
  username: string
  onLogout: () => void
}

const CELEBRATION_KEY = 'dq_celebration_enabled'

// Warna avatar berdasarkan huruf pertama username
function getAvatarColor(username: string): string {
  const colors = [
    'bg-violet-500',
    'bg-blue-500',
    'bg-emerald-500',
    'bg-orange-500',
    'bg-pink-500',
    'bg-cyan-500',
    'bg-amber-500',
    'bg-rose-500',
  ]
  const index = username.charCodeAt(0) % colors.length
  return colors[index]
}

export default function TodoHeader({
  completedCount,
  totalCount,
  progressPercentage,
  username,
  onLogout,
}: TodoHeaderProps) {
  const [open, setOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)
  
  // State untuk pengaturan kejutan (default true)
  const [celebrationEnabled, setCelebrationEnabled] = useState<boolean>(() => {
    const saved = localStorage.getItem(CELEBRATION_KEY)
    return saved !== null ? saved === 'true' : true
  })
  
  const hasCelebrated = useRef(false)

  const avatarColor = getAvatarColor(username)
  const initial = username.charAt(0).toUpperCase()

  // Simpan pengaturan tiap berubah
  useEffect(() => {
    localStorage.setItem(CELEBRATION_KEY, String(celebrationEnabled))
  }, [celebrationEnabled])

  // Tutup dropdown kalau klik di luar
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Efek Kejutan: tembak confetti saat progress mencapai 100%
  useEffect(() => {
    if (progressPercentage === 100 && totalCount > 0) {
      if (celebrationEnabled && !hasCelebrated.current) {
        hasCelebrated.current = true
        const duration = 2000
        const end = Date.now() + duration

        const frame = () => {
          confetti({
            particleCount: 5,
            angle: 60,
            spread: 55,
            origin: { x: 0 },
            colors: ['#3b82f6', '#10b981', '#f59e0b']
          })
          confetti({
            particleCount: 5,
            angle: 120,
            spread: 55,
            origin: { x: 1 },
            colors: ['#3b82f6', '#10b981', '#f59e0b']
          })

          if (Date.now() < end) {
            requestAnimationFrame(frame)
          }
        }
        frame()
      }
    } else {
      // Reset status perayaan jika progress turun di bawah 100%
      hasCelebrated.current = false
    }
  }, [progressPercentage, totalCount, celebrationEnabled])

  return (
    <div className="bg-slate-900 p-6 text-white">
      {/* Baris atas: Logo + Avatar */}
      <div className="flex items-center justify-between mb-4">
        {/* Logo & Judul */}
        <div className="flex items-center gap-3">
          <ListTodo className="text-blue-400" size={28} />
          <div>
            <h1 className="text-2xl font-bold tracking-wide">Daily Quests</h1>
            <p className="text-slate-400 text-xs">Halo, @{username}!</p>
          </div>
        </div>

        {/* Avatar + Dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setOpen(prev => !prev)}
            title={`@${username}`}
            className={`w-9 h-9 rounded-full ${avatarColor} flex items-center justify-center text-white font-bold text-sm ring-2 ring-white/20 hover:ring-white/50 transition-all focus:outline-none focus:ring-white/60`}
          >
            {initial}
          </button>

          {/* Dropdown menu */}
          {open && (
            <div className="absolute right-0 mt-2 w-64 bg-white rounded-xl shadow-xl border border-slate-100 overflow-hidden z-50 animate-in fade-in slide-in-from-top-1 duration-150">
              {/* Info user */}
              <div className="px-4 py-3 border-b border-slate-100">
                <div className="flex items-center gap-2.5">
                  <div className={`w-8 h-8 rounded-full ${avatarColor} flex items-center justify-center text-white font-bold text-sm shrink-0`}>
                    {initial}
                  </div>
                  <div className="min-w-0">
                    <p className="text-slate-800 font-semibold text-sm truncate">@{username}</p>
                    <p className="text-slate-400 text-xs">Pengaturan Akun</p>
                  </div>
                </div>
              </div>

              {/* Menu items */}
              <div className="p-2 space-y-1">
                {/* Toggle Kejutan */}
                <div className="flex items-center justify-between px-3 py-2 text-sm text-slate-600 rounded-lg">
                  <div className="flex items-center gap-2.5">
                    <PartyPopper size={16} className="text-slate-400" />
                    <span>Kejutan 100%</span>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input 
                      type="checkbox" 
                      className="sr-only peer" 
                      checked={celebrationEnabled}
                      onChange={(e) => setCelebrationEnabled(e.target.checked)}
                    />
                    <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-500"></div>
                  </label>
                </div>

                <div className="h-px bg-slate-100 my-1 mx-2" />

                <button
                  onClick={() => { setOpen(false); onLogout() }}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors font-medium"
                >
                  <LogOut size={16} />
                  Keluar
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Progress Bar */}
      <div className="space-y-2">
        <div className="flex justify-between text-sm font-medium text-slate-300">
          <span>Progress</span>
          <span className="flex items-center gap-1">
            {progressPercentage === 100 && totalCount > 0 ? (
              <Trophy size={16} className="text-yellow-400" />
            ) : null}
            {completedCount} / {totalCount} ({progressPercentage}%)
          </span>
        </div>
        <div className="h-2.5 w-full bg-slate-700 rounded-full overflow-hidden">
          <div
            className="h-full bg-blue-500 transition-all duration-500 ease-out rounded-full"
            style={{ width: `${progressPercentage}%` }}
          />
        </div>
      </div>
    </div>
  )
}
