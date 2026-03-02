'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'

type ConversationStatus = 'open' | 'closed' | 'snoozed'

interface Conversation {
  id: string
  visitorId: string
  status: ConversationStatus
  tags: string[]
  unreadCount: number
  updatedAt: string
  createdAt: string
  visitorName?: string
  visitorEmail?: string
}

function timeAgo(date: string) {
  const diff = Date.now() - new Date(date).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  return `${Math.floor(hrs / 24)}d ago`
}

const statusColors: Record<ConversationStatus, string> = {
  open: 'bg-green-500/20 text-green-400',
  closed: 'bg-slate-500/20 text-slate-400',
  snoozed: 'bg-yellow-500/20 text-yellow-400',
}

export default function ConversationsPage() {
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/conversations')
      .then((r) => r.json())
      .then((data) => { setConversations(data); setLoading(false) })
      .catch(() => setLoading(false))
  }, [])

  return (
    <div className="p-6">
      <h1 className="text-white text-2xl font-bold mb-6">Conversations</h1>
      {loading ? (
        <div className="text-slate-400 text-sm">Loading…</div>
      ) : conversations.length === 0 ? (
        <div className="text-slate-400 text-sm">No conversations yet.</div>
      ) : (
        <div className="bg-slate-900 rounded-xl border border-slate-800 overflow-hidden">
          {conversations.map((conv) => (
            <Link
              key={conv.id}
              href={`/conversations/${conv.id}`}
              className="flex items-center gap-4 px-5 py-4 border-b border-slate-800 hover:bg-slate-800 transition-colors last:border-0"
            >
              <div className="w-9 h-9 rounded-full bg-indigo-600 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                {(conv.visitorName || conv.visitorEmail || 'A').slice(0, 2).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-white font-medium text-sm">
                    {conv.visitorName || conv.visitorEmail || 'Anonymous'}
                  </span>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${statusColors[conv.status]}`}>
                    {conv.status}
                  </span>
                </div>
                {conv.tags?.length > 0 && (
                  <div className="flex gap-1 mt-0.5">
                    {conv.tags.map((t) => (
                      <span key={t} className="text-[10px] bg-slate-700 text-slate-300 px-1.5 py-0.5 rounded">
                        {t}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <div className="flex items-center gap-3 flex-shrink-0">
                {conv.unreadCount > 0 && (
                  <span className="bg-indigo-600 text-white text-[10px] px-1.5 py-0.5 rounded-full">
                    {conv.unreadCount}
                  </span>
                )}
                <span className="text-slate-500 text-xs">{timeAgo(conv.updatedAt)}</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
