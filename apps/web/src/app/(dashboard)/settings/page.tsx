'use client'

import { useState, useEffect } from 'react'

interface FaqEntry {
  id: string
  triggerKeywords: string[]
  response: string
}

interface WorkspaceData {
  id: string
  apiKey: string
  widgetColor: string
  welcomeMessage: string
  offlineMessage: string
  subscription?: { tier: 'free' | 'starter' | 'pro' }
}

type Tab = 'widget' | 'bot' | 'billing'

const plans = [
  {
    name: 'Free',
    price: '$0',
    period: '',
    features: ['1 seat', '30-day history', 'Basic widget', 'Email support'],
    tier: 'free' as const,
  },
  {
    name: 'Starter',
    price: '$9',
    period: '/mo',
    features: ['3 seats', 'Unlimited history', 'Custom widget color', 'Priority support'],
    tier: 'starter' as const,
    popular: true,
  },
  {
    name: 'Pro',
    price: '$19',
    period: '/mo',
    features: ['Unlimited seats', 'Unlimited history', 'Bot FAQ shortcuts', 'Priority support'],
    tier: 'pro' as const,
  },
]

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)
  const handleCopy = async () => {
    await navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }
  return (
    <button
      onClick={handleCopy}
      className="text-xs px-3 py-1.5 bg-slate-700 hover:bg-slate-600 text-slate-300 hover:text-white rounded-lg transition-colors"
    >
      {copied ? '✓ Copied' : 'Copy'}
    </button>
  )
}

function WidgetPreview({ color, welcomeMessage }: { color: string; welcomeMessage: string }) {
  return (
    <div className="relative w-64">
      {/* Chat bubble */}
      <div className="bg-slate-700 rounded-2xl rounded-br-sm p-4 border border-slate-600 mb-3">
        <div className="flex items-center gap-2 mb-2">
          <div className="w-6 h-6 rounded-full flex items-center justify-center text-xs" style={{ backgroundColor: color }}>
            💬
          </div>
          <span className="text-white text-xs font-medium">ChatKit Bot</span>
        </div>
        <p className="text-slate-300 text-sm">{welcomeMessage || 'Hi! How can we help you?'}</p>
      </div>
      {/* Launcher button */}
      <div className="flex justify-end">
        <div
          className="w-12 h-12 rounded-full flex items-center justify-center text-white text-xl shadow-lg"
          style={{ backgroundColor: color }}
        >
          💬
        </div>
      </div>
    </div>
  )
}

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState<Tab>('widget')
  const [workspace, setWorkspace] = useState<WorkspaceData | null>(null)
  const [widgetColor, setWidgetColor] = useState('#4f46e5')
  const [welcomeMessage, setWelcomeMessage] = useState('')
  const [offlineMessage, setOfflineMessage] = useState('')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  // FAQ
  const [faqEntries, setFaqEntries] = useState<FaqEntry[]>([])
  const [newKeywords, setNewKeywords] = useState('')
  const [newResponse, setNewResponse] = useState('')
  const [addingFaq, setAddingFaq] = useState(false)

  useEffect(() => {
    fetch('/api/workspace')
      .then((r) => r.json())
      .then((data) => {
        setWorkspace(data)
        setWidgetColor(data.widgetColor || '#4f46e5')
        setWelcomeMessage(data.welcomeMessage || '')
        setOfflineMessage(data.offlineMessage || '')
      })
      .catch(() => {})
    fetch('/api/faq')
      .then((r) => r.json())
      .then((data) => setFaqEntries(Array.isArray(data) ? data : []))
      .catch(() => {})
  }, [])

  const saveWidget = async () => {
    setSaving(true)
    await fetch('/api/workspace', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ widgetColor, welcomeMessage, offlineMessage }),
    })
    setSaving(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const addFaq = async () => {
    if (!newKeywords.trim() || !newResponse.trim()) return
    setAddingFaq(true)
    const keywords = newKeywords.split(',').map((k) => k.trim()).filter(Boolean)
    const res = await fetch('/api/faq', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ triggerKeywords: keywords, response: newResponse }),
    })
    if (res.ok) {
      const entry = await res.json()
      setFaqEntries((prev) => [...prev, entry])
      setNewKeywords('')
      setNewResponse('')
    }
    setAddingFaq(false)
  }

  const tier = workspace?.subscription?.tier ?? 'free'
  const isPro = tier === 'pro'

  const snippetCode = `<script src="https://cdn.chatkit.io/widget.js" data-workspace="${workspace?.apiKey ?? 'YOUR_API_KEY'}"></script>`

  const tabs: { key: Tab; label: string }[] = [
    { key: 'widget', label: 'Widget' },
    { key: 'bot', label: 'Bot' },
    { key: 'billing', label: 'Billing' },
  ]

  return (
    <div className="p-6 max-w-3xl">
      <h1 className="text-white text-2xl font-bold mb-6">Settings</h1>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 bg-slate-900 p-1 rounded-xl w-fit">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
              activeTab === tab.key
                ? 'bg-indigo-600 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Widget Tab */}
      {activeTab === 'widget' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Form */}
            <div className="space-y-5">
              {/* Color picker */}
              <div>
                <label className="block text-slate-300 text-sm font-medium mb-2">Widget Color</label>
                <div className="flex items-center gap-3">
                  <div
                    className="w-10 h-10 rounded-full cursor-pointer ring-2 ring-slate-600 overflow-hidden"
                    style={{ backgroundColor: widgetColor }}
                  >
                    <input
                      type="color"
                      value={widgetColor}
                      onChange={(e) => setWidgetColor(e.target.value)}
                      className="w-full h-full opacity-0 cursor-pointer"
                    />
                  </div>
                  <input
                    type="text"
                    value={widgetColor}
                    onChange={(e) => setWidgetColor(e.target.value)}
                    className="bg-slate-700 border border-slate-600 text-white rounded-lg px-3 py-2 text-sm font-mono w-32 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              {/* Welcome message */}
              <div>
                <label className="block text-slate-300 text-sm font-medium mb-2">Welcome Message</label>
                <textarea
                  value={welcomeMessage}
                  onChange={(e) => setWelcomeMessage(e.target.value)}
                  rows={3}
                  className="w-full bg-slate-700 border border-slate-600 text-white placeholder-slate-400 rounded-xl px-4 py-3 text-sm resize-none focus:outline-none focus:border-indigo-500"
                  placeholder="Hi! How can we help you?"
                />
              </div>

              {/* Offline message */}
              <div>
                <label className="block text-slate-300 text-sm font-medium mb-2">Offline Message</label>
                <textarea
                  value={offlineMessage}
                  onChange={(e) => setOfflineMessage(e.target.value)}
                  rows={3}
                  className="w-full bg-slate-700 border border-slate-600 text-white placeholder-slate-400 rounded-xl px-4 py-3 text-sm resize-none focus:outline-none focus:border-indigo-500"
                  placeholder="We're offline right now. Leave a message!"
                />
              </div>

              <button
                onClick={saveWidget}
                disabled={saving}
                className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-xl text-sm font-medium transition-colors"
              >
                {saving ? 'Saving…' : saved ? '✓ Saved' : 'Save Changes'}
              </button>
            </div>

            {/* Preview */}
            <div>
              <label className="block text-slate-300 text-sm font-medium mb-3">Live Preview</label>
              <div className="bg-slate-900 rounded-xl p-6 border border-slate-800 flex items-end justify-end min-h-48">
                <WidgetPreview color={widgetColor} welcomeMessage={welcomeMessage} />
              </div>
            </div>
          </div>

          {/* Embed snippet */}
          <div>
            <h3 className="text-white font-semibold mb-3">Embed Snippet</h3>
            <p className="text-slate-400 text-sm mb-3">
              Add this snippet to your website&apos;s{' '}
              <code className="text-indigo-400">&lt;head&gt;</code> or before the closing{' '}
              <code className="text-indigo-400">&lt;/body&gt;</code> tag.
            </p>
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-start gap-4">
              <code className="flex-1 text-sm text-green-400 font-mono break-all">{snippetCode}</code>
              <CopyButton text={snippetCode} />
            </div>
          </div>
        </div>
      )}

      {/* Bot Tab */}
      {activeTab === 'bot' && (
        <div>
          {!isPro ? (
            <div className="bg-indigo-600/10 border border-indigo-600/30 rounded-xl p-6 text-center">
              <div className="text-3xl mb-3">🤖</div>
              <h3 className="text-white font-semibold text-lg mb-2">Pro Feature</h3>
              <p className="text-slate-400 text-sm mb-4">
                FAQ Bot shortcuts are available on the Pro plan. Upgrade to enable automatic responses.
              </p>
              <button
                onClick={async () => {
                  const res = await fetch('/api/stripe/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ tier: 'pro' }) })
                  const data = await res.json()
                  if (data.url) window.location.href = data.url
                }}
                className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-medium transition-colors"
              >
                Upgrade to Pro — $19/mo
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {/* FAQ list */}
              <div>
                <h3 className="text-white font-semibold mb-3">FAQ Entries ({faqEntries.length})</h3>
                {faqEntries.length === 0 ? (
                  <p className="text-slate-400 text-sm">No FAQ entries yet. Add one below.</p>
                ) : (
                  <div className="space-y-2">
                    {faqEntries.map((entry) => (
                      <div
                        key={entry.id}
                        className="bg-slate-900 border border-slate-800 rounded-xl px-4 py-3"
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap gap-1 mb-1">
                              {entry.triggerKeywords.map((kw) => (
                                <span
                                  key={kw}
                                  className="text-xs bg-indigo-600/20 text-indigo-400 px-2 py-0.5 rounded-full"
                                >
                                  {kw}
                                </span>
                              ))}
                            </div>
                            <p className="text-slate-300 text-sm">{entry.response}</p>
                          </div>
                          <button className="text-slate-500 hover:text-red-400 text-lg transition-colors">
                            ×
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Add FAQ form */}
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
                <h4 className="text-white font-medium mb-3">Add FAQ Entry</h4>
                <div className="space-y-3">
                  <div>
                    <label className="block text-slate-400 text-xs mb-1">
                      Trigger Keywords (comma-separated)
                    </label>
                    <input
                      type="text"
                      value={newKeywords}
                      onChange={(e) => setNewKeywords(e.target.value)}
                      placeholder="pricing, cost, how much"
                      className="w-full bg-slate-700 border border-slate-600 text-white placeholder-slate-400 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 text-xs mb-1">Response</label>
                    <textarea
                      value={newResponse}
                      onChange={(e) => setNewResponse(e.target.value)}
                      rows={3}
                      placeholder="Our pricing starts at $9/mo on the Starter plan…"
                      className="w-full bg-slate-700 border border-slate-600 text-white placeholder-slate-400 rounded-lg px-3 py-2 text-sm resize-none focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                  <button
                    onClick={addFaq}
                    disabled={addingFaq || !newKeywords.trim() || !newResponse.trim()}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-lg text-sm font-medium transition-colors"
                  >
                    {addingFaq ? 'Adding…' : 'Add Entry'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Billing Tab */}
      {activeTab === 'billing' && (
        <div className="space-y-6">
          {/* Current plan */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-400 text-sm">Current Plan</p>
                <p className="text-white font-semibold text-xl capitalize">{tier}</p>
              </div>
              <span className="bg-indigo-600/20 text-indigo-400 text-sm px-3 py-1 rounded-full font-medium capitalize">
                {tier}
              </span>
            </div>
          </div>

          {/* Plan cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {plans.map((plan) => (
              <div
                key={plan.tier}
                className={`relative bg-slate-900 border rounded-xl p-5 ${
                  plan.popular
                    ? 'border-indigo-500 ring-1 ring-indigo-500'
                    : 'border-slate-800'
                }`}
              >
                {plan.popular && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <span className="bg-indigo-600 text-white text-xs px-3 py-1 rounded-full font-medium">
                      Most Popular
                    </span>
                  </div>
                )}
                <h3 className="text-white font-semibold mb-1">{plan.name}</h3>
                <div className="flex items-baseline gap-0.5 mb-4">
                  <span className="text-3xl font-bold text-white">{plan.price}</span>
                  <span className="text-slate-400 text-sm">{plan.period}</span>
                </div>
                <ul className="space-y-2 mb-5">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-center gap-2 text-slate-300 text-sm">
                      <span className="text-green-400">✓</span>
                      {feat}
                    </li>
                  ))}
                </ul>
                {tier === plan.tier ? (
                  <div className="w-full py-2 bg-slate-700 text-slate-400 text-sm rounded-lg text-center">
                    Current Plan
                  </div>
                ) : (
                  <button
                    onClick={async () => {
                      const res = await fetch('/api/stripe/checkout', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ tier: plan.tier }),
                      })
                      const data = await res.json()
                      if (data.url) window.location.href = data.url
                    }}
                    className={`w-full py-2 text-sm rounded-lg transition-colors font-medium ${
                      plan.popular
                        ? 'bg-indigo-600 hover:bg-indigo-500 text-white'
                        : 'bg-slate-700 hover:bg-slate-600 text-white'
                    }`}
                  >
                    {plan.price === '$0' ? 'Downgrade' : 'Upgrade'}
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
