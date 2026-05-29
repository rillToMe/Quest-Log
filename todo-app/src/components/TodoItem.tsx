import { CheckCircle, Circle, Trash2, Calendar } from 'lucide-react'
import type { Todo } from '../types'

interface TodoItemProps {
  todo: Todo
  onToggle: (id: string, currentStatus: boolean) => Promise<void>
  onDelete: (id: string) => Promise<void>
}

function formatDueDate(dateString: string | null): string | null {
  if (!dateString) return null

  // Ganti '-' → '/' agar Date parsing aman di semua browser
  const due = new Date(dateString.replace(/-/g, '/'))
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  due.setHours(0, 0, 0, 0)

  const diffDays = Math.round((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))

  if (diffDays === 0) return 'Hari ini'
  if (diffDays === 1) return 'Besok'
  if (diffDays === -1) return 'Kemarin'

  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(due)
}

export default function TodoItem({ todo, onToggle, onDelete }: TodoItemProps) {
  const formattedDate = formatDueDate(todo.due_date)
  const isOverdue = !todo.is_completed && formattedDate === 'Kemarin'

  return (
    <li
      className={`group flex items-center justify-between p-3.5 rounded-xl border transition-all duration-200 ${
        todo.is_completed
          ? 'bg-slate-50 border-slate-100'
          : isOverdue
          ? 'bg-red-50/30 border-red-200 hover:border-red-300'
          : 'bg-white border-slate-200 hover:border-blue-300 hover:shadow-sm'
      }`}
    >
      <div
        className="flex items-start gap-3 flex-1 cursor-pointer"
        onClick={() => onToggle(todo.id, todo.is_completed)}
      >
        <div
          className={`mt-0.5 transition-colors ${
            todo.is_completed
              ? 'text-green-500'
              : 'text-slate-300 group-hover:text-blue-400'
          }`}
        >
          {todo.is_completed ? <CheckCircle size={22} /> : <Circle size={22} />}
        </div>
        <div className="flex flex-col flex-1">
          <span
            className={`transition-all ${
              todo.is_completed
                ? 'line-through text-slate-400'
                : 'text-slate-700 font-medium'
            }`}
          >
            {todo.task}
          </span>
          {formattedDate && (
            <span
              className={`flex items-center gap-1 text-xs mt-1 ${
                todo.is_completed
                  ? 'text-slate-400'
                  : isOverdue
                  ? 'text-red-500 font-medium'
                  : 'text-slate-500'
              }`}
            >
              <Calendar size={12} />
              {formattedDate}
            </span>
          )}
        </div>
      </div>

      <button
        onClick={() => onDelete(todo.id)}
        className="text-slate-300 hover:text-red-500 transition-colors p-2 opacity-0 group-hover:opacity-100 focus:opacity-100"
        title="Hapus quest"
      >
        <Trash2 size={18} />
      </button>
    </li>
  )
}
