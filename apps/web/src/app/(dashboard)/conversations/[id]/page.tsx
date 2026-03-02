'use client'

import { useState, useEffect, useRef, useCallback, use } from 'react'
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

interface Message {
  id: string
  conversationId: string
  senderType: 'visitor' | 'operator' | 'bot'
  content: string
  createdAt: string
}

interface Visitor {
  id: string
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
  return `${days}d ago`
}

function formatDate(date: string | Date) {
  return new Date(date).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

const statusBadgeColors: Record<ConversationStatus, string> = {
  open: 'bg-green-500/20 text-green-400',
  closed: 'bg-slate-500/20 text-slate-400',
  snoozed: 'bg-yellow-500/20 text-yellow-400',
}

export default function ConversationDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const [conversation, setConversation] = useState<Conversation | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [visitor, setVisitor] = useState<Visitor | null>(null)
  const [replyText, setReplyText] = useState('')
  const [sending, setSending] = useState(false)
  const [newTag, setNewTag] = useState('')
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const loadConversation = useCallback(async () => {
    const res = await fetch(`/api/conversations/${id}`)
    if (res.ok) setConversation(await res.json())
  }, [id])

  const loadMessages = useCallback(async () => {
    const res = await fetch(`/api/conversations/${id}/messages`)
    if (res.ok) setMessages(await res.json())
  }, [id])

  useEffect(() => {
    loadConversation()
    loadMessages()
  }, [loadConversation, loadMessages])

  // Auto-scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const sendMessage = async () => {
    if (!replyText.trim()) return
    setSending(true)
    await fetch(`/api/conversations/${id}/messages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: replyText.trim(), senderType: 'operator' }),
    })
    setReplyText('')
    await loadMessages()
    setSending(false)
  }

  const addTag = async () => {
    if (!newTag.trim() || !conversation) return
    const updatedTags = [...(conversation.tags || []), newTag.trim()]
    await fetch(`/api/conversations/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tags: updatedTags }),
    })
    setNewTag('')
    await loadConversation()
  }

  const removeTag = async (tag: string) => {
    if (!conversation) return
    const updatedTags = conversation.tags.filter((t) => t !== tag)
    await fetch(`/api/conversations/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tags: updatedTags }),
    })
    await loadConversation()
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault()
      sendMessage()
    }
  }

  const visitorName = conversation?.visitorName || conversation?.visitorEmail || 'Anonymous'

  return (
    <div className="flex h-full bg-slate-800">
      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Breadcrumb */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center gap-2 text-sm">
          <Link href="/conversations" className="text-slate-400 hover:text-white transition-colors">
            Conversations
          </Link>
          <span className="text-slate-600">›</span>
          <span className="text-white font-medium">{visitorName}</span>
          {conversation && (
            <span
              className={`ml-2 text-xs px-2 py-0.5 rounded-full font-medium ${statusBadgeColors[conversation.status]}`}
            >
              {conversation.status}
            </span>
          )}
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3">
          {messages.length === 0 ? (
            <div className="text-center text-slate-500 text-sm py-8">No messages yet</div>
          ) : (
            messages.map((msg) => {
              if (msg.senderType === 'bot') {
                return (
                  <div key={msg.id} className="flex justify-center">
                    <div className="max-w-sm bg-yellow-500/10 border border-yellow-500/20 text-yellow-300 text-xs px-3 py-2 rounded-lg">
                      🤖 {msg.content}
                      <div className="text-yellow-500/50 text-[10px] mt-1 text-right">
                        {timeAgo(msg.createdAt)}
                      </div>
                    </div>
                  </div>
                )
              }
              const isOperator = msg.senderType === 'operator'
              return (
                <div key={msg.id} className={`flex ${isOperator ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-xs lg:max-w-md px-4 py-2.5 rounded-2xl text-sm ${
                      isOperator
                        ? 'bg-indigo-600 text-white rounded-br-sm'
                        : 'bg-slate-700 text-slate-100 rounded-bl-sm'
                    }`}
                  >
                    {msg.content}
                    <div
                      className={`text-[10px] mt-1 ${isOperator ? 'text-indigo-200' : 'text-slate-400'} text-right`}
                    >
                      {timeAgo(msg.createdAt)}
                    </div>
                  </div>
                </div>
              )
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Reply input */}
        <div className="px-6 py-4 border-t border-slate-800">
          <div className="flex gap-3 items-end">
            <textarea
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              onKeyDown={handleKeyDown}
              rows={3}
              placeholder="Type a reply... (Cmd+Enter to send)"
              className="flex-1 bg-slate-700 border border-slate-600 text-white placeholder-slate-400 rounded-xl px-4 py-3 text-sm resize-none focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
            />
            <button
              onClick={sendMessage}
              disabled={sending || !replyText.trim()}
              className="px-4 py-3 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl text-sm font-medium transition-colors"
            >
              {sending ? '...' : 'Send'}
            </button>
          </div>
        </div>
      </div>

      {/* Right sidebar */}
      <div className="w-72 flex-shrink-0 bg-slate-900 border-l border-slate-800 overflow-y-auto">
        {/* Visitor info */}
        <div className="p-4 border-b border-slate-800">
          <h3 className="text-slate-400 text-xs font-semibold uppercase tracking-wider mb-3">Visitor</h3>
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-full bg-indigo-600 flex items-center justify-center text-white font-bold">
              {visitorName.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <p className="text-white text-sm font-medium">{visitorName}</p>
              {conversation?.visitorEmail && (
                <p className="text-slate-400 text-xs">{conversation.visitorEmail}</p>
              )}
            </div>
          </div>
          {conversation && (
            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">First seen</span>
                <span className="text-slate-300">—</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Last seen</span>
                <span className="text-slate-300">—</span>
              </div>
            </div>
          )}
        </div>

        {/* Tags */}
        <div className="p-4 border-b border-slate-800">
          <h3 className="text-slate-400 text-xs font-semibold uppercase tracking-wider mb-3">Tags</h3>
          <div className="flex flex-wrap gap-1.5 mb-3">
            {conversation?.tags?.length ? (
              conversation.tags.map((tag) => (
                <span
                  key={tag}
                  className="flex items-center gap-1 text-xs bg-slate-700 text-slate-300 px-2 py-0.5 rounded-full"
                >
                  {tag}
                  <button
                    onClick={() => removeTag(tag)}
                    className="text-slate-400 hover:text-red-400 ml-0.5"
                  >
                    ×
                  </button>
                </span>
              ))
            ) : (
              <p className="text-slate-500 text-xs">No tags</p>
            )}
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={newTag}
              onChange={(e) => setNewTag(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addTag()}
              placeholder="Add tag..."
              className="flex-1 bg-slate-700 border border-slate-600 text-white placeholder-slate-400 rounded-lg px-2 py-1 text-xs focus:outline-none focus:border-indigo-500"
            />
            <button
              onClick={addTag}
              className="text-xs px-2 py-1 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg transition-colors"
            >
              Add
            </button>
          </div>
        </div>

        {/* Conversation metadata */}
        <div className="p-4">
          <h3 className="text-slate-400 text-xs font-semibold uppercase tracking-wider mb-3">
            Conversation
          </h3>
          {conversation && (
            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Status</span>
                <span
                  className={`px-2 py-0.5 rounded-full font-medium ${statusBadgeColors[conversation.status]}`}
                >
                  {conversation.status}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Created</span>
                <span className="text-slate-300">{formatDate(conversation.createdAt)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Messages</span>
                <span className="text-slate-300">{messages.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Unread</span>
                <span className="text-slate-300">{conversation.unreadCount}</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
