'use client'

import { useState } from 'react'
import Link from 'next/link'

function CopyButton({ text, label = 'Copy' }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false)
  const handleCopy = async () => {
    await navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }
  return (
    <button
      onClick={handleCopy}
      className="text-xs px-3 py-1.5 bg-slate-600 hover:bg-slate-500 text-slate-200 rounded-lg transition-colors flex-shrink-0"
    >
      {copied ? '✓ Copied' : label}
    </button>
  )
}

const features = [
  {
    icon: '⚡',
    title: '2-Line Install',
    desc: 'Drop one script tag and you&apos;re live. No SDK, no npm, no build step.',
  },
  {
    icon: '📡',
    title: 'Real-Time SSE',
    desc: 'Messages arrive instantly via Server-Sent Events. No WebSockets, no polling.',
  },
  {
    icon: '🌙',
    title: 'Offline Fallback',
    desc: 'Visitors can still leave messages when you&apos;re offline. We&apos;ll email you.',
  },
  {
    icon: '🤖',
    title: 'Bot FAQ Shortcuts',
    desc: 'Set up keyword triggers for instant auto-replies. Free support at 3 AM.',
  },
  {
    icon: '👥',
    title: 'Visitor History',
    desc: 'See every visitor across sessions. Know who&apos;s returning before they say hello.',
  },
  {
    icon: '💳',
    title: 'Stripe Billing',
    desc: 'Upgrade from free to paid in one click. Cancel any time, no questions asked.',
  },
]

const comparisons = [
  {
    feature: 'Price',
    chatkit: '$0 – $19/mo',
    crisp: '$25/mo+',
    intercom: '$74/mo+',
    tidio: '$19/mo+',
    ckWins: true,
  },
  {
    feature: 'Seats',
    chatkit: 'Unlimited (Pro)',
    crisp: 'Per seat pricing',
    intercom: 'Per seat pricing',
    tidio: 'Per seat pricing',
    ckWins: true,
  },
  {
    feature: 'History',
    chatkit: 'Unlimited (Paid)',
    crisp: '30 days (Free)',
    intercom: '6 months (Starter)',
    tidio: '30 days (Free)',
    ckWins: true,
  },
  {
    feature: 'Bot',
    chatkit: '✅ Pro plan',
    crisp: '✅ Paid add-on',
    intercom: '✅ Very expensive',
    tidio: '✅ Paid add-on',
    ckWins: false,
  },
  {
    feature: 'Widget size',
    chatkit: '< 5KB',
    crisp: '~80KB',
    intercom: '~150KB',
    tidio: '~60KB',
    ckWins: true,
  },
]

const testimonials = [
  {
    quote:
      "I was paying $74/mo for Intercom and getting maybe 5 chats a month. Switched to ChatKit at $9 and haven't looked back.",
    author: 'Marco T.',
    role: 'Founder, ShipFast Clone',
    avatar: 'MT',
  },
  {
    quote:
      "The 2-line install is not a gimmick — I literally had it running in 3 minutes. My indie app finally feels like a real product.",
    author: 'Sarah K.',
    role: 'Solo dev, NoteSync',
    avatar: 'SK',
  },
  {
    quote:
      'Crisp wanted $25/mo just for the basics. ChatKit gives me everything I need for $9. The SSE is buttery smooth.',
    author: 'Raj P.',
    role: 'Builder, LaunchPad',
    avatar: 'RP',
  },
]

const snippetCode = `<script src="https://cdn.chatkit.io/widget.js"
  data-workspace="YOUR_KEY"></script>`

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-slate-950 text-white">
      {/* ── Sticky Header ─────────────────────────────────────────────── */}
      <header className="sticky top-0 z-50 bg-slate-950/90 backdrop-blur-sm border-b border-slate-800">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-2xl">💬</span>
            <span className="font-bold text-lg">ChatKit</span>
          </div>
          <nav className="hidden md:flex items-center gap-6">
            <a href="#features" className="text-slate-400 hover:text-white text-sm transition-colors">
              Features
            </a>
            <a href="#pricing" className="text-slate-400 hover:text-white text-sm transition-colors">
              Pricing
            </a>
            <a href="#install" className="text-slate-400 hover:text-white text-sm transition-colors">
              Docs
            </a>
          </nav>
          <Link
            href="/signup"
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-sm font-medium transition-colors"
          >
            Get Started Free
          </Link>
        </div>
      </header>

      {/* ── Hero ────────────────────────────────────────────────────────── */}
      <section className="relative max-w-6xl mx-auto px-6 py-24 flex flex-col lg:flex-row items-center gap-16">
        {/* Glow */}
        <div className="absolute inset-0 bg-indigo-600/5 rounded-3xl blur-3xl pointer-events-none" />

        <div className="flex-1 text-center lg:text-left">
          <div className="inline-flex items-center gap-2 bg-indigo-600/10 border border-indigo-600/20 text-indigo-400 text-xs px-3 py-1.5 rounded-full mb-6">
            <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-pulse" />
            Crisp alternative · $9/mo flat
          </div>
          <h1 className="text-5xl lg:text-6xl font-extrabold leading-tight mb-6 bg-gradient-to-br from-white to-slate-300 bg-clip-text text-transparent">
            Live chat for
            <br />
            indie SaaS.
          </h1>
          <p className="text-slate-400 text-xl mb-8 max-w-lg">
            Drop a 2-line script tag, get real-time chat in minutes.
            <br />
            <span className="text-white">Crisp, but $9/mo.</span>
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center lg:justify-start">
            <Link
              href="/signup"
              className="px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-base font-semibold transition-colors"
            >
              Get Started Free →
            </Link>
            <a
              href="#features"
              className="px-6 py-3 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-base font-semibold transition-colors border border-slate-700"
            >
              See Demo
            </a>
          </div>
        </div>

        {/* Widget mockup */}
        <div className="flex-shrink-0 w-72">
          <div className="bg-slate-800 rounded-2xl border border-slate-700 shadow-2xl overflow-hidden">
            {/* Header */}
            <div className="bg-indigo-600 px-4 py-3 flex items-center gap-2">
              <div className="w-2 h-2 bg-white rounded-full" />
              <span className="text-white text-sm font-medium">ChatKit Support</span>
            </div>
            {/* Messages */}
            <div className="p-4 space-y-3">
              <div className="flex gap-2">
                <div className="w-7 h-7 bg-indigo-600 rounded-full flex-shrink-0 flex items-center justify-center text-xs">
                  💬
                </div>
                <div className="bg-slate-700 rounded-2xl rounded-tl-sm px-3 py-2 text-sm text-slate-200 max-w-[180px]">
                  Hi! How can we help you today? 👋
                </div>
              </div>
              <div className="flex justify-end">
                <div className="bg-indigo-600 rounded-2xl rounded-tr-sm px-3 py-2 text-sm text-white max-w-[180px]">
                  I need help with pricing
                </div>
              </div>
              <div className="flex gap-2">
                <div className="w-7 h-7 bg-indigo-600 rounded-full flex-shrink-0 flex items-center justify-center text-xs">
                  🤖
                </div>
                <div className="bg-slate-700 rounded-2xl rounded-tl-sm px-3 py-2 text-sm text-slate-200 max-w-[180px]">
                  We start at $9/mo — no per-seat fees!
                </div>
              </div>
            </div>
            {/* Input */}
            <div className="px-4 pb-4">
              <div className="bg-slate-700 rounded-xl px-3 py-2.5 text-slate-500 text-sm">
                Type a message…
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Social proof bar ────────────────────────────────────────────── */}
      <section className="border-y border-slate-800 bg-slate-900/50">
        <div className="max-w-6xl mx-auto px-6 py-6 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-slate-400 text-sm font-medium">Built for indie makers</p>
          <div className="flex flex-wrap justify-center gap-4">
            {[
              { val: '500+', label: 'installs' },
              { val: '<5KB', label: 'widget size' },
              { val: 'SSE', label: 'no WebSockets' },
              { val: '99.9%', label: 'uptime' },
            ].map(({ val, label }) => (
              <div
                key={label}
                className="flex items-center gap-2 bg-slate-800 border border-slate-700 rounded-full px-4 py-1.5"
              >
                <span className="text-white font-bold text-sm">{val}</span>
                <span className="text-slate-400 text-xs">{label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Features grid ───────────────────────────────────────────────── */}
      <section id="features" className="max-w-6xl mx-auto px-6 py-24">
        <div className="text-center mb-12">
          <h2 className="text-4xl font-bold mb-4">Everything you need. Nothing you don&apos;t.</h2>
          <p className="text-slate-400 text-lg">Ship faster with a chat widget that just works.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {features.map((f) => (
            <div
              key={f.title}
              className="bg-slate-900 border border-slate-800 rounded-2xl p-6 hover:border-indigo-600/50 transition-colors"
            >
              <div className="text-3xl mb-4">{f.icon}</div>
              <h3 className="text-white font-semibold text-lg mb-2">{f.title}</h3>
              <p
                className="text-slate-400 text-sm leading-relaxed"
                dangerouslySetInnerHTML={{ __html: f.desc.replace(/&apos;/g, "'") }}
              />
            </div>
          ))}
        </div>
      </section>

      {/* ── Code snippet ────────────────────────────────────────────────── */}
      <section id="install" className="max-w-3xl mx-auto px-6 py-12">
        <div className="text-center mb-8">
          <h2 className="text-3xl font-bold mb-3">Install in 30 seconds</h2>
          <p className="text-slate-400">Two lines. That&apos;s it.</p>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
          <div className="flex items-start justify-between gap-4 mb-1">
            <span className="text-slate-500 text-xs font-mono">HTML</span>
            <CopyButton text={snippetCode} />
          </div>
          <pre className="text-green-400 font-mono text-sm leading-relaxed overflow-x-auto">{snippetCode}</pre>
        </div>
      </section>

      {/* ── Pricing ─────────────────────────────────────────────────────── */}
      <section id="pricing" className="max-w-6xl mx-auto px-6 py-24">
        <div className="text-center mb-12">
          <h2 className="text-4xl font-bold mb-4">Simple, honest pricing</h2>
          <p className="text-slate-400 text-lg">No per-seat fees. No hidden charges.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto">
          {[
            {
              name: 'Free',
              price: '$0',
              period: '',
              highlight: false,
              tag: null,
              features: ['1 seat', '30-day chat history', 'Basic widget', 'Email support'],
            },
            {
              name: 'Starter',
              price: '$9',
              period: '/mo',
              highlight: true,
              tag: '✨ Most Popular',
              features: ['3 seats', 'Unlimited history', 'Custom widget color', 'Priority support'],
            },
            {
              name: 'Pro',
              price: '$19',
              period: '/mo',
              highlight: false,
              tag: null,
              features: ['Unlimited seats', 'Unlimited history', 'Bot FAQ shortcuts', 'Priority support'],
            },
          ].map((plan) => (
            <div
              key={plan.name}
              className={`relative rounded-2xl p-6 border ${
                plan.highlight
                  ? 'bg-indigo-600 border-indigo-500 shadow-lg shadow-indigo-600/25'
                  : 'bg-slate-900 border-slate-800'
              }`}
            >
              {plan.tag && (
                <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
                  <span className="bg-white text-indigo-600 text-xs px-3 py-1 rounded-full font-bold">
                    {plan.tag}
                  </span>
                </div>
              )}
              <h3 className="font-semibold text-lg mb-2">{plan.name}</h3>
              <div className="flex items-baseline gap-0.5 mb-5">
                <span className="text-4xl font-extrabold">{plan.price}</span>
                <span className={`text-sm ${plan.highlight ? 'text-indigo-200' : 'text-slate-400'}`}>
                  {plan.period}
                </span>
              </div>
              <ul className="space-y-2 mb-6">
                {plan.features.map((feat) => (
                  <li key={feat} className="flex items-center gap-2 text-sm">
                    <span className={plan.highlight ? 'text-indigo-200' : 'text-green-400'}>✓</span>
                    <span className={plan.highlight ? 'text-indigo-100' : 'text-slate-300'}>{feat}</span>
                  </li>
                ))}
              </ul>
              <Link
                href="/signup"
                className={`block w-full py-2.5 rounded-xl text-sm font-semibold text-center transition-colors ${
                  plan.highlight
                    ? 'bg-white text-indigo-600 hover:bg-indigo-50'
                    : 'bg-indigo-600 hover:bg-indigo-500 text-white'
                }`}
              >
                Get started
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* ── Comparison table ────────────────────────────────────────────── */}
      <section className="max-w-5xl mx-auto px-6 py-12">
        <div className="text-center mb-10">
          <h2 className="text-3xl font-bold mb-3">How we stack up</h2>
          <p className="text-slate-400">ChatKit wins on price and simplicity — every time.</p>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
          <div className="grid grid-cols-5 px-5 py-3 border-b border-slate-800 text-xs font-semibold text-slate-400 uppercase tracking-wider">
            <div>Feature</div>
            <div className="text-indigo-400">ChatKit</div>
            <div>Crisp</div>
            <div>Intercom</div>
            <div>Tidio</div>
          </div>
          {comparisons.map((row, i) => (
            <div
              key={row.feature}
              className={`grid grid-cols-5 px-5 py-3 text-sm border-b border-slate-800 last:border-0 ${
                i % 2 === 0 ? '' : 'bg-slate-900/50'
              }`}
            >
              <div className="text-slate-300 font-medium">{row.feature}</div>
              <div className={`font-semibold ${row.ckWins ? 'text-green-400' : 'text-white'}`}>
                {row.chatkit}
              </div>
              <div className="text-slate-400">{row.crisp}</div>
              <div className="text-slate-400">{row.intercom}</div>
              <div className="text-slate-400">{row.tidio}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ── Testimonials ────────────────────────────────────────────────── */}
      <section className="max-w-6xl mx-auto px-6 py-24">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold mb-3">Loved by indie makers</h2>
          <p className="text-slate-400">Real builders. Real savings.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {testimonials.map((t) => (
            <div
              key={t.author}
              className="bg-slate-900 border border-slate-800 rounded-2xl p-6 hover:border-indigo-600/30 transition-colors"
            >
              <p className="text-slate-300 text-sm leading-relaxed mb-5">&ldquo;{t.quote}&rdquo;</p>
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-indigo-600 flex items-center justify-center text-white text-xs font-bold">
                  {t.avatar}
                </div>
                <div>
                  <p className="text-white text-sm font-medium">{t.author}</p>
                  <p className="text-slate-500 text-xs">{t.role}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── Final CTA ───────────────────────────────────────────────────── */}
      <section className="max-w-6xl mx-auto px-6 py-24">
        <div className="bg-gradient-to-r from-indigo-600 to-indigo-800 rounded-3xl p-12 text-center">
          <h2 className="text-4xl font-extrabold mb-4">Start for free.</h2>
          <p className="text-indigo-100 text-lg mb-8">Upgrade when you&apos;re ready. No credit card required.</p>
          <Link
            href="/signup"
            className="inline-flex items-center gap-2 px-8 py-4 bg-white text-indigo-600 rounded-xl font-bold text-lg hover:bg-indigo-50 transition-colors"
          >
            Get Started Free →
          </Link>
        </div>
      </section>

      {/* ── Footer ──────────────────────────────────────────────────────── */}
      <footer className="border-t border-slate-800 bg-slate-900">
        <div className="max-w-6xl mx-auto px-6 py-10">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-2">
              <span className="text-xl">💬</span>
              <span className="font-bold">ChatKit</span>
              <span className="text-slate-500 text-sm">— Live chat for indie SaaS</span>
            </div>
            <nav className="flex gap-6">
              {['Features', 'Pricing', 'Docs', 'Login', 'Sign Up'].map((item) => (
                <a
                  key={item}
                  href={`/${item.toLowerCase().replace(' ', '')}`}
                  className="text-slate-400 hover:text-white text-sm transition-colors"
                >
                  {item}
                </a>
              ))}
            </nav>
          </div>
          <p className="text-slate-600 text-xs text-center mt-8">
            © {new Date().getFullYear()} ThreeStack. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  )
}
