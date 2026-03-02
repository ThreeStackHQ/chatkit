'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'

interface Visitor {
  id: string
  workspaceId: string
  name?: string
  email?: string
  metadata?: Record<string, unknown>
  firstSeenAt: string
  lastSeenAt: string
}

function timeAgo(date: string | Date) {
  const diff = Date.now() - new Date(date).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  const days = Math.floor(hrs / 24)
  if (days < 7) return `${days}d ago`
  return new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

function initials(name?: string, email?: string) {
  const str = name || email || 'A'
  return str.slice(0, 2).toUpperCase()
}

export default function VisitorsPage() {
  const router = useRouter()
  const [visitors, setVisitors] = useState<Visitor[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  useEffect(() => {
    fetch('/api/visitors')
      .then((r) => r.json())
      .then((data) => { setVisitors(Array.isArray(data) ? data : []); setLoading(false) })
      .catch(() => setLoading(false))
  }, [])

  const filtered = visitors.filter((v) => {
    if (!search) return true
    const q = search.toLowerCase()
    return (
      v.name?.toLowerCase().includes(q) ||
      v.email?.toLowerCase().includes(q) ||
      v.id.toLowerCase().includes(q)
    )
  })

  const handleRowClick = (visitorId: string) => {
    router.push(`/conversations?visitor=${visitorId}`)
  }

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-white text-2xl font-bold">Visitors</h1>
          <p className="text-slate-400 text-sm mt-1">
            {visitors.length} visitor{visitors.length !== 1 ? 's' : ''} total
          </p>
        </div>
      </div>

      {/* Search */}
      <div className="relative mb-4">
        <svg
          className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
          />
        </svg>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name or email…"
          className="w-full bg-slate-700 border border-slate-600 text-white placeholder-slate-400 rounded-xl pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
        />
      </div>

      {loading ? (
        <div className="text-slate-400 text-sm py-8 text-center">Loading…</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16">
          <div className="text-5xl mb-4">👥</div>
          {visitors.length === 0 ? (
            <>
              <p className="text-white font-semibold text-lg mb-2">No visitors yet</p>
              <p className="text-slate-400 text-sm max-w-sm mx-auto">
                Install the widget to start collecting visitors.
              </p>
              <a
                href="/settings"
                className="inline-block mt-4 text-indigo-400 hover:text-indigo-300 text-sm underline"
              >
                Go to Settings →
              </a>
            </>
          ) : (
            <p className="text-slate-400 text-sm">No visitors match your search.</p>
          )}
        </div>
      ) : (
        <div className="bg-slate-900 rounded-xl border border-slate-800 overflow-hidden">
          {/* Table header */}
          <div className="grid grid-cols-12 px-5 py-3 border-b border-slate-800 text-slate-400 text-xs font-semibold uppercase tracking-wider">
            <div className="col-span-5">Visitor</div>
            <div className="col-span-3">Last Seen</div>
            <div className="col-span-3">First Seen</div>
            <div className="col-span-1">Meta</div>
          </div>

          {/* Rows */}
          {filtered.map((visitor) => (
            <button
              key={visitor.id}
              onClick={() => handleRowClick(visitor.id)}
              className="w-full grid grid-cols-12 px-5 py-4 border-b border-slate-800 last:border-0 hover:bg-slate-800 transition-colors text-left"
            >
              {/* Avatar + name/email */}
              <div className="col-span-5 flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                  {initials(visitor.name, visitor.email)}
                </div>
                <div className="min-w-0">
                  {visitor.name && (
                    <p className="text-white text-sm font-medium truncate">{visitor.name}</p>
                  )}
                  {visitor.email ? (
                    <p className={`text-xs truncate ${visitor.name ? 'text-slate-400' : 'text-white text-sm font-medium'}`}>
                      {visitor.email}
                    </p>
                  ) : !visitor.name ? (
                    <p className="text-slate-500 text-sm italic">Anonymous</p>
                  ) : null}
                </div>
              </div>

              {/* Last seen */}
              <div className="col-span-3 flex items-center">
                <span className="text-slate-400 text-sm">{timeAgo(visitor.lastSeenAt)}</span>
              </div>

              {/* First seen */}
              <div className="col-span-3 flex items-center">
                <span className="text-slate-400 text-sm">{timeAgo(visitor.firstSeenAt)}</span>
              </div>

              {/* Metadata badge */}
              <div className="col-span-1 flex items-center">
                {visitor.metadata && Object.keys(visitor.metadata).length > 0 ? (
                  <span className="text-[10px] bg-indigo-600/20 text-indigo-400 px-1.5 py-0.5 rounded font-medium">
                    {Object.keys(visitor.metadata).length}
                  </span>
                ) : (
                  <span className="text-slate-600">—</span>
                )}
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
