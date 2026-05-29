import { useState, useEffect, useCallback } from 'react'
import type { Todo, FilterType } from '../types'

const API_BASE = 'http://localhost:8080/api'

type OnUnauthorized = () => void

export function useTodos(token: string, onUnauthorized: OnUnauthorized) {
  const [todos, setTodos] = useState<Todo[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<FilterType>('all')

  const authHeaders = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  }

  const fetchTodos = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/todos`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (res.status === 401) { onUnauthorized(); return }
      if (res.ok) setTodos(await res.json())
    } catch (err) {
      console.error('Gagal fetch todos:', err)
    } finally {
      setLoading(false)
    }
  }, [token]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    fetchTodos()
  }, [fetchTodos])

  const addTodo = async (task: string, dueDate: string) => {
    const res = await fetch(`${API_BASE}/todos`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ task, due_date: dueDate || null }),
    })
    if (res.status === 401) { onUnauthorized(); return }
    if (res.ok) await fetchTodos()
    else console.error('Gagal tambah todo:', await res.text())
  }

  const toggleTodo = async (id: string, currentStatus: boolean) => {
    const res = await fetch(`${API_BASE}/todos/${id}`, {
      method: 'PATCH',
      headers: authHeaders,
      body: JSON.stringify({ is_completed: !currentStatus }),
    })
    if (res.status === 401) { onUnauthorized(); return }
    if (res.ok) await fetchTodos()
    else console.error('Gagal toggle todo:', await res.text())
  }

  const deleteTodo = async (id: string) => {
    const res = await fetch(`${API_BASE}/todos/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    })
    if (res.status === 401) { onUnauthorized(); return }
    if (!res.ok) console.error('Gagal hapus todo:', await res.text())
    // Optimistic update: hapus langsung dari state
    setTodos(prev => prev.filter(t => t.id !== id))
  }

  const clearCompleted = async () => {
    const completedIds = todos.filter(t => t.is_completed).map(t => t.id)
    if (completedIds.length === 0) return
    // Optimistic update dulu
    setTodos(prev => prev.filter(t => !t.is_completed))
    await Promise.all(
      completedIds.map(id =>
        fetch(`${API_BASE}/todos/${id}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        })
      )
    )
  }

  // Derived state
  const completedCount = todos.filter(t => t.is_completed).length
  const totalCount = todos.length
  const progressPercentage = totalCount === 0 ? 0 : Math.round((completedCount / totalCount) * 100)

  const filteredTodos = todos.filter(todo => {
    if (filter === 'active') return !todo.is_completed
    if (filter === 'completed') return todo.is_completed
    return true
  })

  return {
    todos,
    filteredTodos,
    loading,
    filter,
    setFilter,
    completedCount,
    totalCount,
    progressPercentage,
    addTodo,
    toggleTodo,
    deleteTodo,
    clearCompleted,
  }
}
