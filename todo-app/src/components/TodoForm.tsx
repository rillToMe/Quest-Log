import { useState, useRef } from 'react'
import { Plus, Calendar, X } from 'lucide-react'

interface TodoFormProps {
  onAdd: (task: string, dueDate: string) => Promise<void>
}

function getTodayString() {
  const today = new Date()
  const yyyy = today.getFullYear()
  const mm = String(today.getMonth() + 1).padStart(2, '0')
  const dd = String(today.getDate()).padStart(2, '0')
  return `${yyyy}-${mm}-${dd}`
}

function formatDateShort(dateStr: string) {
  // "2025-06-15" → "15 Jun"
  const date = new Date(dateStr.replace(/-/g, '/'))
  return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short' }).format(date)
}

export default function TodoForm({ onAdd }: TodoFormProps) {
  const [newTask, setNewTask] = useState('')
  const [dueDate, setDueDate] = useState('')
  const dateInputRef = useRef<HTMLInputElement>(null)
  const minDate = getTodayString()

  const openDatePicker = () => {
    dateInputRef.current?.showPicker?.()
    dateInputRef.current?.focus()
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newTask.trim()) return

    const finalDueDate = dueDate || minDate

    if (finalDueDate < minDate) {
      alert('Nggak bisa nambahin quest untuk hari yang udah lewat!')
      return
    }
    await onAdd(newTask.trim(), finalDueDate)
    setNewTask('')
    setDueDate('')
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2 mb-6">
      <div className="flex-1 flex bg-slate-50 border border-slate-200 rounded-xl overflow-hidden focus-within:ring-2 focus-within:ring-blue-500 transition-all">
        {/* Input teks */}
        <input
          type="text"
          value={newTask}
          onChange={e => setNewTask(e.target.value)}
          placeholder="Tambahkan quest baru..."
          className="flex-1 px-4 py-3 bg-transparent focus:outline-none text-sm"
        />

        {/* Area tanggal — hanya muncul kalau ada nilai, atau icon kalender */}
        <div className="border-l border-slate-200 flex items-center px-3 gap-1.5 shrink-0">
          {dueDate ? (
            // Tanggal sudah dipilih → tampilkan label + tombol hapus
            <>
              <button
                type="button"
                onClick={openDatePicker}
                className="flex items-center gap-1 text-xs text-blue-600 font-medium hover:text-blue-700 transition-colors"
              >
                <Calendar size={13} />
                {formatDateShort(dueDate)}
              </button>
              <button
                type="button"
                onClick={() => setDueDate('')}
                title="Hapus tanggal"
                className="text-slate-300 hover:text-red-400 transition-colors"
              >
                <X size={14} />
              </button>
            </>
          ) : (
            // Belum ada tanggal → tampilkan icon kalender saja
            <button
              type="button"
              onClick={openDatePicker}
              title="Pilih tanggal target"
              className="text-slate-300 hover:text-blue-500 transition-colors p-0.5"
            >
              <Calendar size={17} />
            </button>
          )}

          {/* Input date native — tersembunyi, dipanggil lewat showPicker() */}
          <input
            ref={dateInputRef}
            type="date"
            value={dueDate}
            min={minDate}
            onChange={e => setDueDate(e.target.value)}
            className="sr-only"
          />
        </div>
      </div>

      {/* Tombol tambah */}
      <button
        type="submit"
        disabled={!newTask.trim()}
        className="bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white px-5 py-3 rounded-xl transition-colors flex items-center justify-center shrink-0"
      >
        <Plus size={24} />
      </button>
    </form>
  )
}
