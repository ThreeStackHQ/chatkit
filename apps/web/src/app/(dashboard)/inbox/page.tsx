'use client'

import { useState, useEffect, useRef, useCallback } from 'react'

type ConversationStatus = 'open' | 'closed' | 'snoozed'

interface Conversation {
  id: string
  visitorId: string
  status: ConversationStatus
  tags: string[]
  unreadCount: number
  updatedAt: string
  createdAt: string
  // Joined from API (may vary)
  visitorName?: string
  visitorEmail?: string
  lastMessage?: string
}

interface Message {
  id: string
  conversationId: string
  senderType: 'visitor' | 'operator' | 'bot'
  content: string
  createdAt: string
}

type FilterTab = 'all' | ConversationStatus

function timeAgo(date: string | Date) {
  const diff = Date.now() - new Date(date).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h`
  const days = Math.floor(hrs / 24)
  return `${days}d`
}

function initials(name?: string, email?: string) {
  const str = name || email || 'A'
  return str.slice(0, 2).toUpperCase()
}

const statusBadgeColors: Record<ConversationStatus, string> = {
  open: 'bg-green-500/20 text-green-400',
  closed: 'bg-slate-500/20 text-slate-400',
  snoozed: 'bg-yellow-500/20 text-yellow-400',
}

export default function InboxPage() {
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [activeId, setActiveId] = useState<string | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [filterTab, setFilterTab] = useState<FilterTab>('all')
  const [replyText, setReplyText] = useState('')
  const [sending, setSending] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  // Fetch conversations
  const loadConversations = useCallback(async () => {
    const url = filterTab === 'all' ? '/api/conversations' : `/api/conversations?status=${filterTab}`
    const res = await fetch(url)
    if (res.ok) {
      const data = await res.json()
      setConversations(data)
    }
  }, [filterTab])

  useEffect(() => {
    loadConversations()
  }, [loadConversations])

  // SSE for real-time updates
  useEffect(() => {
    const es = new EventSource('/api/stream')
    es.onmessage = (e) => {
      try {
        const data = JSON.parse(e.data)
        if (data.type === 'conversation_update' || data.type === 'new_message') {
          loadConversations()
          if (activeId && data.conversationId === activeId) {
            loadMessages(activeId)
          }
        }
      } catch {}
    }
    return () => es.close()
  }, [activeId, loadConversations])

  // Load messages for active conversation
  const loadMessages = useCallback(async (id: string) => {
    const res = await fetch(`/api/conversations/${id}/messages`)
    if (res.ok) {
      const data = await res.json()
      setMessages(data)
    }
  }, [])

  useEffect(() => {
    if (activeId) loadMessages(activeId)
  }, [activeId, loadMessages])

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const activeConversation = conversations.find((c) => c.id === activeId)

  const filteredConversations = filterTab === 'all'
    ? conversations
    : conversations.filter((c) => c.status === filterTab)

  const counts: Record<FilterTab, number> = {
    all: conversations.length,
    open: conversations.filter((c) => c.status === 'open').length,
    closed: conversations.filter((c) => c.status === 'closed').length,
    snoozed: conversations.filter((c) => c.status === 'snoozed').length,
  }

  const sendMessage = async () => {
    if (!activeId || !replyText.trim()) return
    setSending(true)
    await fetch(`/api/conversations/${activeId}/messages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: replyText.trim(), senderType: 'operator' }),
    })
    setReplyText('')
    await loadMessages(activeId)
    setSending(false)
  }

  const closeConversation = async () => {
    if (!activeId) return
    await fetch(`/api/conversations/${activeId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'closed' }),
    })
    await loadConversations()
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault()
      sendMessage()
    }
  }

  const tabs: { key: FilterTab; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'open', label: 'Open' },
    { key: 'closed', label: 'Closed' },
    { key: 'snoozed', label: 'Snoozed' },
  ]

  return (
    <div className="flex h-full bg-slate-800">
      {/* Left panel — conversation list */}
      <div className="w-80 flex-shrink-0 bg-slate-900 border-r border-slate-800 flex flex-col">
        {/* Header */}
        <div className="px-4 py-4 border-b border-slate-800">
          <h1 className="text-white font-semibold text-lg">Inbox</h1>
        </div>

        {/* Filter tabs */}
        <div className="flex px-2 py-2 gap-1 border-b border-slate-800">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setFilterTab(tab.key)}
              className={`flex-1 flex items-center justify-center gap-1 px-2 py-1.5 rounded-md text-xs font-medium transition-colors ${
                filterTab === tab.key
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              {tab.label}
              {counts[tab.key] > 0 && (
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                    filterTab === tab.key ? 'bg-indigo-500 text-white' : 'bg-slate-700 text-slate-300'
                  }`}
                >
                  {counts[tab.key]}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Conversation list */}
        <div className="flex-1 overflow-y-auto">
          {filteredConversations.length === 0 ? (
            <div className="p-6 text-center text-slate-500 text-sm">No conversations</div>
          ) : (
            filteredConversations.map((conv) => (
              <button
                key={conv.id}
                onClick={() => setActiveId(conv.id)}
                className={`w-full px-4 py-3 text-left flex items-start gap-3 border-b border-slate-800/50 transition-colors ${
                  activeId === conv.id ? 'bg-indigo-600/20 border-l-2 border-l-indigo-500' : 'hover:bg-slate-800'
                }`}
              >
                {/* Avatar */}
                <div className="w-9 h-9 rounded-full bg-indigo-600 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                  {initials(conv.visitorName, conv.visitorEmail)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="text-white text-sm font-medium truncate">
                      {conv.visitorName || conv.visitorEmail || 'Anonymous'}
                    </span>
                    <span className="text-slate-500 text-xs flex-shrink-0 ml-2">
                      {timeAgo(conv.updatedAt)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-slate-400 text-xs truncate flex-1">
                      {conv.lastMessage || 'No messages yet'}
                    </span>
                    {conv.unreadCount > 0 && (
                      <span className="bg-indigo-600 text-white text-[10px] px-1.5 py-0.5 rounded-full flex-shrink-0">
                        {conv.unreadCount}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            ))
          )}
        </div>
      </div>

      {/* Right panel — message thread */}
      <div className="flex-1 flex flex-col min-w-0">
        {!activeConversation ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <div className="text-4xl mb-3">💬</div>
              <p className="text-slate-400 text-sm">← Select a conversation</p>
            </div>
          </div>
        ) : (
          <>
            {/* Conversation header */}
            <div className="px-6 py-4 border-b border-slate-800 flex items-center gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-white font-semibold">
                    {activeConversation.visitorName || activeConversation.visitorEmail || 'Anonymous'}
                  </h2>
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusBadgeColors[activeConversation.status]}`}
                  >
                    {activeConversation.status}
                  </span>
                  {activeConversation.tags?.map((tag) => (
                    <span key={tag} className="text-xs px-2 py-0.5 rounded-full bg-slate-700 text-slate-300">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
              {activeConversation.status !== 'closed' && (
                <button
                  onClick={closeConversation}
                  className="text-xs px-3 py-1.5 bg-slate-700 hover:bg-slate-600 text-slate-300 hover:text-white rounded-lg transition-colors"
                >
                  Close
                </button>
              )}
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3">
              {messages.map((msg) => {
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
                      <div className={`text-[10px] mt-1 ${isOperator ? 'text-indigo-200' : 'text-slate-400'} text-right`}>
                        {timeAgo(msg.createdAt)}
                      </div>
                    </div>
                  </div>
                )
              })}
              <div ref={messagesEndRef} />
            </div>

            {/* Reply input */}
            <div className="px-6 py-4 border-t border-slate-800">
              <div className="flex gap-3 items-end">
                <textarea
                  ref={textareaRef}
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
          </>
        )}
      </div>
    </div>
  )
}
