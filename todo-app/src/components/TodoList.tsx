import { CheckCircle } from 'lucide-react'
import type { FilterType, Todo } from '../types'
import TodoItem from './TodoItem'

interface TodoListProps {
  todos: Todo[]
  loading: boolean
  filter: FilterType
  completedCount: number
  onFilterChange: (f: FilterType) => void
  onToggle: (id: string, currentStatus: boolean) => Promise<void>
  onDelete: (id: string) => Promise<void>
  onClearCompleted: () => Promise<void>
}

const FILTER_LABELS: Record<FilterType, string> = {
  all: 'Semua',
  active: 'Aktif',
  completed: 'Selesai',
}

export default function TodoList({
  todos,
  loading,
  filter,
  completedCount,
  onFilterChange,
  onToggle,
  onDelete,
  onClearCompleted,
}: TodoListProps) {
  return (
    <>
      {/* Filter Tabs + Clear Button */}
      <div className="flex justify-between items-center mb-4">
        <div className="flex gap-1 bg-slate-100 p-1 rounded-lg">
          {(Object.keys(FILTER_LABELS) as FilterType[]).map(f => (
            <button
              key={f}
              onClick={() => onFilterChange(f)}
              className={`px-3 py-1.5 rounded-md text-sm font-medium transition-all ${
                filter === f
                  ? 'bg-white text-blue-600 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              {FILTER_LABELS[f]}
            </button>
          ))}
        </div>

        {completedCount > 0 && (
          <button
            onClick={onClearCompleted}
            className="text-xs text-slate-400 hover:text-red-500 font-medium transition-colors"
          >
            Hapus Selesai
          </button>
        )}
      </div>

      {/* List */}
      <div className="max-h-[50vh] overflow-y-auto pr-1 space-y-2 custom-scrollbar">
        {loading ? (
          <p className="text-center text-slate-500 py-8 text-sm">Memuat data...</p>
        ) : todos.length === 0 ? (
          <div className="text-center py-10 text-slate-400">
            <div className="inline-block p-4 bg-slate-50 rounded-full mb-3">
              <CheckCircle size={32} className="text-slate-300" />
            </div>
            <p className="text-sm">Nggak ada quest di kategori ini.</p>
          </div>
        ) : (
          <ul className="space-y-2">
            {todos.map(todo => (
              <TodoItem
                key={todo.id}
                todo={todo}
                onToggle={onToggle}
                onDelete={onDelete}
              />
            ))}
          </ul>
        )}
      </div>
    </>
  )
}
