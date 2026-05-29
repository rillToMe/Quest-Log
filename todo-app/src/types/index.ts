export interface Todo {
  id: string
  task: string
  is_completed: boolean
  created_at: string
  due_date: string | null
}

export type FilterType = 'all' | 'active' | 'completed'
