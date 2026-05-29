import { useState } from 'react'
import Auth from './components/Auth'
import TodoHeader from './components/TodoHeader'
import TodoForm from './components/TodoForm'
import TodoList from './components/TodoList'
import MainLayout from './layouts/MainLayout'
import { useTodos } from './hooks/useTodos'

const TOKEN_KEY = 'dq_token'
const USER_KEY = 'dq_username'

export default function App() {
  const [token, setToken] = useState<string>(() => localStorage.getItem(TOKEN_KEY) ?? '')
  const [username, setUsername] = useState<string>(() => localStorage.getItem(USER_KEY) ?? '')

  const handleLogin = (newToken: string, newUsername: string) => {
    localStorage.setItem(TOKEN_KEY, newToken)
    localStorage.setItem(USER_KEY, newUsername)
    setToken(newToken)
    setUsername(newUsername)
  }

  const handleLogout = () => {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
    setToken('')
    setUsername('')
  }

  const {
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
  } = useTodos(token, handleLogout) // 401 → auto logout

  // Kalau belum login, tampilkan halaman Auth
  if (!token) {
    return <Auth onLogin={handleLogin} />
  }

  return (
    <MainLayout>
      <TodoHeader
        completedCount={completedCount}
        totalCount={totalCount}
        progressPercentage={progressPercentage}
        username={username}
        onLogout={handleLogout}
      />
      <div className="p-6">
        <TodoForm onAdd={addTodo} />
        <TodoList
          todos={filteredTodos}
          loading={loading}
          filter={filter}
          completedCount={completedCount}
          onFilterChange={setFilter}
          onToggle={toggleTodo}
          onDelete={deleteTodo}
          onClearCompleted={clearCompleted}
        />
      </div>
    </MainLayout>
  )
}