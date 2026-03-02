'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function SignupPage() {
  const router = useRouter()
  const [name, setName] = useState('')
  const [workspaceName, setWorkspaceName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')

    const res = await fetch('/api/auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, workspaceName, email, password }),
    })

    const data = (await res.json()) as { error?: string }

    if (!res.ok) {
      setError(data.error ?? 'Signup failed')
      setLoading(false)
      return
    }

    router.push('/login')
  }

  return (
    <div style={{
      width: '100%',
      maxWidth: 400,
      padding: '2rem',
      backgroundColor: '#1a1a2e',
      borderRadius: '12px',
      border: '1px solid #2d2d4e',
    }}>
      <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 700, color: '#818cf8', margin: 0 }}>ChatKit</h1>
        <p style={{ color: '#9ca3af', marginTop: '0.5rem' }}>Create your workspace</p>
      </div>

      <form onSubmit={handleSubmit}>
        {[
          { label: 'Your Name', value: name, setter: setName, type: 'text', placeholder: 'John Doe' },
          { label: 'Workspace Name', value: workspaceName, setter: setWorkspaceName, type: 'text', placeholder: 'Acme Corp' },
          { label: 'Email', value: email, setter: setEmail, type: 'email', placeholder: 'john@acme.com' },
          { label: 'Password', value: password, setter: setPassword, type: 'password', placeholder: '••••••••' },
        ].map(({ label, value, setter, type, placeholder }) => (
          <div key={label} style={{ marginBottom: '1rem' }}>
            <label style={{ display: 'block', color: '#d1d5db', marginBottom: '0.5rem', fontSize: '0.875rem' }}>
              {label}
            </label>
            <input
              type={type}
              value={value}
              onChange={(e) => setter(e.target.value)}
              placeholder={placeholder}
              required
              style={{
                width: '100%',
                padding: '0.75rem',
                backgroundColor: '#0f0f1a',
                border: '1px solid #374151',
                borderRadius: '8px',
                color: '#fff',
                fontSize: '1rem',
                boxSizing: 'border-box',
              }}
            />
          </div>
        ))}

        {error && (
          <p style={{ color: '#f87171', fontSize: '0.875rem', marginBottom: '1rem' }}>{error}</p>
        )}

        <button
          type="submit"
          disabled={loading}
          style={{
            width: '100%',
            padding: '0.875rem',
            backgroundColor: '#4f46e5',
            color: '#fff',
            border: 'none',
            borderRadius: '8px',
            fontSize: '1rem',
            fontWeight: 600,
            cursor: loading ? 'not-allowed' : 'pointer',
            opacity: loading ? 0.7 : 1,
            marginTop: '0.5rem',
          }}
        >
          {loading ? 'Creating workspace...' : 'Create workspace'}
        </button>
      </form>

      <p style={{ textAlign: 'center', color: '#9ca3af', marginTop: '1.5rem', fontSize: '0.875rem' }}>
        Already have an account?{' '}
        <a href="/login" style={{ color: '#818cf8', textDecoration: 'none' }}>Sign in</a>
      </p>
    </div>
  )
}
