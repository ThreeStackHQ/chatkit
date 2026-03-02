import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'

export default async function DashboardPage() {
  const session = await auth()
  if (!session?.user) redirect('/login')

  return (
    <div style={{ padding: '2rem', backgroundColor: '#0f0f14', minHeight: '100vh', color: '#fff' }}>
      <h1 style={{ color: '#818cf8' }}>ChatKit Dashboard</h1>
      <p style={{ color: '#9ca3af' }}>Welcome, {session.user.name}!</p>
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: '1rem',
        marginTop: '2rem',
      }}>
        {['Conversations', 'Visitors', 'FAQ Bot', 'Settings'].map((item) => (
          <div key={item} style={{
            padding: '1.5rem',
            backgroundColor: '#1a1a2e',
            borderRadius: '12px',
            border: '1px solid #2d2d4e',
          }}>
            <h3 style={{ color: '#818cf8', margin: 0 }}>{item}</h3>
          </div>
        ))}
      </div>
    </div>
  )
}
