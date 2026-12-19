import { useEffect, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useNavigate } from 'react-router'
import { isSupabaseConfigured, supabase } from './supabase'

function LoginPage() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isSignUp, setIsSignUp] = useState(false)
  const [message, setMessage] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    setMessage('')

    if (!isSupabaseConfigured) {
      setMessage('Configura le variabili di ambiente Supabase.')
      return
    }

    const result = isSignUp
      ? await supabase.auth.signUp({ email, password })
      : await supabase.auth.signInWithPassword({ email, password })

    if (result.error) {
      setMessage(result.error.message)
      return
    }

    if (isSignUp) {
      setMessage('Registrazione completata. Controlla la tua email o accedi.')
    } else {
      navigate('/todos')
    }
  }

  return (
    <main className="auth-page">
      <form className="auth-card" onSubmit={handleSubmit}>
        <h1>{isSignUp ? 'Crea un account' : 'Accedi'}</h1>

        <label htmlFor="email">Email</label>
        <input
          id="email"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />

        <label htmlFor="password">Password</label>
        <input
          id="password"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
          minLength={6}
        />

        {message && <p className="message">{message}</p>}

        <button type="submit">
          {isSignUp ? 'Registrati' : 'Accedi'}
        </button>
        <button
          type="button"
          className="link-button"
          onClick={() => setIsSignUp((current) => !current)}
        >
          {isSignUp ? 'Hai gia un account? Accedi' : 'Non hai un account? Registrati'}
        </button>
      </form>
    </main>
  )
}

function TodosPage() {
  const navigate = useNavigate()
  const [todos, setTodos] = useState([])
  const [text, setText] = useState('')
  const [message, setMessage] = useState('')
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    async function loadTodos() {
      const { data, error } = await supabase
        .from('todos')
        .select('id, text')
        .order('created_at', { ascending: true })

      if (error) {
        setMessage(error.message)
      } else {
        setTodos(data)
      }
      setIsLoading(false)
    }

    loadTodos()
  }, [])

  async function handleAdd(event) {
    event.preventDefault()
    const cleanText = text.trim()
    if (!cleanText) return

    const { data, error } = await supabase
      .from('todos')
      .insert({ text: cleanText })
      .select('id, text')
      .single()

    if (error) {
      setMessage(error.message)
      return
    }

    setTodos((current) => [...current, data])
    setText('')
  }

  async function handleDelete(id) {
    const { error } = await supabase
      .from('todos')
      .delete()
      .eq('id', id)

    if (error) {
      setMessage(error.message)
      return
    }

    setTodos((current) => current.filter((todo) => todo.id !== id))
  }

  async function handleLogout() {
    await supabase.auth.signOut()
    navigate('/login')
  }

  return (
    <main className="todo-page">
      <header className="todo-header">
        <h1>La mia ToDo List</h1>
        <button type="button" className="logout-button" onClick={handleLogout}>
          Esci
        </button>
      </header>

      <form className="todo-form" onSubmit={handleAdd}>
        <input
          type="text"
          aria-label="Nuovo todo"
          placeholder="Aggiungi un todo"
          value={text}
          onChange={(event) => setText(event.target.value)}
          required
        />
        <button type="submit">Aggiungi</button>
      </form>

      {message && <p className="message">{message}</p>}
      {isLoading && <p>Caricamento...</p>}

      {!isLoading && todos.length === 0 && (
        <p className="empty-state">Nessun todo presente.</p>
      )}

      <ul className="todo-list">
        {todos.map((todo) => (
          <li key={todo.id}>
            <span>{todo.text}</span>
            <button
              type="button"
              className="delete-button"
              aria-label={`Elimina ${todo.text}`}
              onClick={() => handleDelete(todo.id)}
            >
              Elimina
            </button>
          </li>
        ))}
      </ul>
    </main>
  )
}

function ProtectedRoute({ children }) {
  const [session, setSession] = useState(
    isSupabaseConfigured ? undefined : null,
  )

  useEffect(() => {
    if (!isSupabaseConfigured) {
      return
    }

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
    })

    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
    })

    return () => data.subscription.unsubscribe()
  }, [])

  if (session === undefined) return <p className="loading">Caricamento...</p>
  if (!session) return <Navigate to="/login" replace />
  return children
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/todos"
          element={
            <ProtectedRoute>
              <TodosPage />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/todos" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
