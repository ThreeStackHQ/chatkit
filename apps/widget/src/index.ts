interface Config {
  apiKey: string
  workspaceId: string
  baseUrl?: string
}

interface Message {
  id: string
  conversationId: string
  senderType: 'visitor' | 'operator' | 'bot'
  content: string
  createdAt: string
}

interface WorkspaceConfig {
  welcomeMessage: string
  offlineMessage: string
  widgetColor: string
  operatorStatus: string
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

/** SEC-001: Only allow valid hex colors to prevent CSS injection via widgetColor */
function safeColor(color: string): string {
  return /^#[0-9a-fA-F]{3,6}$/.test(color) ? color : '#4f46e5'
}

function h(tag: string, attrs: Record<string, string> = {}, inner = ''): string {
  const a = Object.entries(attrs).map(([k, v]) => ` ${k}="${v}"`).join('')
  return `<${tag}${a}>${inner}</${tag}>`
}

class ChatKitWidget {
  private cfg!: Config
  private wsCfg!: WorkspaceConfig
  private conversationId: string | null = null
  private visitorName: string | null = null
  private visitorEmail: string | null = null
  private isOpen = false
  private unread = 0
  private el!: HTMLElement
  private btn!: HTMLElement
  private win!: HTMLElement
  private msgList!: HTMLElement
  private sse: EventSource | null = null
  private sseBackoff = 1000

  async init(config: Config): Promise<void> {
    this.cfg = config

    // Load stored state
    try {
      const stored = localStorage.getItem('_ck')
      if (stored) {
        const d = JSON.parse(stored) as { conversationId?: string; visitorName?: string; visitorEmail?: string }
        this.conversationId = d.conversationId ?? null
        this.visitorName = d.visitorName ?? null
        this.visitorEmail = d.visitorEmail ?? null
      }
    } catch { /* ignore */ }

    // Fetch workspace config
    try {
      const r = await fetch(`${this.base}/api/widget/config`, { headers: { 'x-api-key': config.apiKey } })
      this.wsCfg = await r.json() as WorkspaceConfig
    } catch {
      this.wsCfg = { welcomeMessage: 'Hi!', offlineMessage: 'Leave a message.', widgetColor: '#4f46e5', operatorStatus: 'offline' }
    }

    this.render()
    if (this.conversationId) this.startSSE()
  }

  private get base(): string {
    return this.cfg.baseUrl ?? ''
  }

  private save(): void {
    try {
      localStorage.setItem('_ck', JSON.stringify({
        conversationId: this.conversationId,
        visitorName: this.visitorName,
        visitorEmail: this.visitorEmail,
      }))
    } catch { /* ignore */ }
  }

  private render(): void {
    this.el = document.createElement('div')
    this.el.id = '_ck_root'
    const c = safeColor(this.wsCfg.widgetColor) // SEC-001: validated hex color only

    this.el.innerHTML = `
      <style>
        #_ck_root * { box-sizing: border-box; font-family: system-ui,sans-serif; }
        #_ck_btn { position:fixed;bottom:20px;right:20px;width:52px;height:52px;border-radius:50%;background:${c};border:none;cursor:pointer;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 16px rgba(0,0,0,.3);z-index:9999;transition:transform .2s; }
        #_ck_btn:hover { transform:scale(1.08); }
        #_ck_badge { position:absolute;top:-4px;right:-4px;background:#ef4444;color:#fff;border-radius:10px;font-size:11px;padding:1px 5px;display:none; }
        #_ck_win { position:fixed;bottom:84px;right:20px;width:340px;height:480px;background:#1a1a2e;border-radius:16px;box-shadow:0 8px 32px rgba(0,0,0,.5);z-index:9999;display:none;flex-direction:column;overflow:hidden;border:1px solid #2d2d4e; }
        #_ck_hdr { background:${c};padding:14px 16px;color:#fff;font-weight:600;font-size:15px; }
        #_ck_msgs { flex:1;overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:8px; }
        ._ck_msg { max-width:80%;padding:8px 12px;border-radius:12px;font-size:14px;line-height:1.4;word-break:break-word; }
        ._ck_visitor { align-self:flex-end;background:${c};color:#fff;border-bottom-right-radius:4px; }
        ._ck_operator { align-self:flex-start;background:#2d2d4e;color:#e5e7eb;border-bottom-left-radius:4px; }
        ._ck_bot { align-self:flex-start;background:#1e3a3a;color:#6ee7b7;border-bottom-left-radius:4px; }
        #_ck_inp { display:flex;padding:10px;border-top:1px solid #2d2d4e;gap:8px;background:#0f0f1a; }
        #_ck_inp input { flex:1;background:#1a1a2e;border:1px solid #374151;border-radius:8px;padding:8px 12px;color:#fff;font-size:14px;outline:none; }
        #_ck_inp button { background:${c};color:#fff;border:none;border-radius:8px;padding:8px 14px;cursor:pointer;font-size:14px; }
        #_ck_capture { padding:16px;display:flex;flex-direction:column;gap:10px; }
        #_ck_capture input { background:#0f0f1a;border:1px solid #374151;border-radius:8px;padding:8px 12px;color:#fff;font-size:14px;outline:none; }
        #_ck_capture button { background:${c};color:#fff;border:none;border-radius:8px;padding:10px;cursor:pointer;font-size:14px;font-weight:600; }
        #_ck_capture p { color:#9ca3af;font-size:13px;margin:0; }
        #_ck_offline { padding:16px;display:flex;flex-direction:column;gap:10px; }
        #_ck_offline textarea { background:#0f0f1a;border:1px solid #374151;border-radius:8px;padding:8px 12px;color:#fff;font-size:14px;outline:none;resize:none;height:80px; }
        #_ck_offline input { background:#0f0f1a;border:1px solid #374151;border-radius:8px;padding:8px 12px;color:#fff;font-size:14px;outline:none; }
        #_ck_offline button { background:${c};color:#fff;border:none;border-radius:8px;padding:10px;cursor:pointer;font-size:14px;font-weight:600; }
        #_ck_offline p { color:#9ca3af;font-size:13px;margin:0; }
      </style>
      <button id="_ck_btn" aria-label="Chat with us">
        <span id="_ck_badge"></span>
        <svg width="22" height="22" fill="none" stroke="#fff" stroke-width="2" viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
      </button>
      <div id="_ck_win" role="dialog" aria-label="Chat window"></div>
    `

    document.body.appendChild(this.el)

    this.btn = this.el.querySelector('#_ck_btn')!
    this.win = this.el.querySelector('#_ck_win')!

    this.btn.addEventListener('click', () => this.toggle())
    this.renderWindow()
  }

  private renderWindow(): void {
    const isOffline = this.wsCfg.operatorStatus === 'offline'

    if (!this.visitorName && !this.visitorEmail) {
      // Show capture form or offline form
      if (isOffline) {
        this.renderOfflineForm()
      } else {
        this.renderCaptureForm()
      }
    } else {
      this.renderChat()
    }
  }

  private renderCaptureForm(): void {
    this.win.innerHTML = `
      <div id="_ck_hdr">${escapeHtml(this.wsCfg.welcomeMessage)}</div>
      <div id="_ck_capture">
        <p>Start a conversation</p>
        <input id="_ck_cap_name" type="text" placeholder="Your name" />
        <input id="_ck_cap_email" type="email" placeholder="Email (optional)" />
        <button id="_ck_cap_btn">Start chat</button>
        <button id="_ck_anon_btn" style="background:transparent;color:#9ca3af;border:1px solid #374151">Continue anonymously</button>
      </div>
    `
    this.win.querySelector('#_ck_cap_btn')!.addEventListener('click', () => {
      const name = (this.win.querySelector('#_ck_cap_name') as HTMLInputElement).value.trim()
      const email = (this.win.querySelector('#_ck_cap_email') as HTMLInputElement).value.trim()
      this.visitorName = name || 'Visitor'
      this.visitorEmail = email || null
      this.save()
      this.renderChat()
    })
    this.win.querySelector('#_ck_anon_btn')!.addEventListener('click', () => {
      this.visitorName = 'Visitor'
      this.save()
      this.renderChat()
    })
  }

  private renderOfflineForm(): void {
    this.win.innerHTML = `
      <div id="_ck_hdr">Leave a message</div>
      <div id="_ck_offline">
        <p>${escapeHtml(this.wsCfg.offlineMessage)}</p>
        <input id="_ck_off_name" type="text" placeholder="Your name" />
        <input id="_ck_off_email" type="email" placeholder="Your email" />
        <textarea id="_ck_off_msg" placeholder="Your message..."></textarea>
        <button id="_ck_off_btn">Send message</button>
        <div id="_ck_off_status" style="color:#6ee7b7;font-size:13px;display:none">Message sent! We'll get back to you soon.</div>
      </div>
    `
    this.win.querySelector('#_ck_off_btn')!.addEventListener('click', async () => {
      const name = (this.win.querySelector('#_ck_off_name') as HTMLInputElement).value.trim()
      const email = (this.win.querySelector('#_ck_off_email') as HTMLInputElement).value.trim()
      const msg = (this.win.querySelector('#_ck_off_msg') as HTMLTextAreaElement).value.trim()
      if (!name || !email || !msg) return

      await fetch(`${this.base}/api/widget/offline-email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-api-key': this.cfg.apiKey },
        body: JSON.stringify({ visitorName: name, visitorEmail: email, messageContent: msg }),
      })

      const status = this.win.querySelector('#_ck_off_status') as HTMLElement
      status.style.display = 'block'
      ;(this.win.querySelector('#_ck_off_btn') as HTMLButtonElement).disabled = true
    })
  }

  private renderChat(): void {
    this.win.innerHTML = `
      <div id="_ck_hdr">${escapeHtml(this.wsCfg.welcomeMessage)}</div>
      <div id="_ck_msgs"></div>
      <div id="_ck_inp">
        <input id="_ck_text" type="text" placeholder="Type a message..." />
        <button id="_ck_send">Send</button>
      </div>
    `

    this.msgList = this.win.querySelector('#_ck_msgs')!

    const input = this.win.querySelector('#_ck_text') as HTMLInputElement
    const sendBtn = this.win.querySelector('#_ck_send')!

    const send = () => {
      const text = input.value.trim()
      if (!text) return
      input.value = ''
      void this.sendMessage(text)
    }

    sendBtn.addEventListener('click', send)
    input.addEventListener('keydown', (e: Event) => {
      if ((e as KeyboardEvent).key === 'Enter') send()
    })

    // Load history
    if (this.conversationId) {
      void this.loadHistory()
      this.startSSE()
    }
  }

  private async loadHistory(): Promise<void> {
    if (!this.conversationId) return
    try {
      const r = await fetch(`${this.base}/api/widget/history/${this.conversationId}`, {
        headers: { 'x-api-key': this.cfg.apiKey },
      })
      const msgs = await r.json() as Message[]
      msgs.forEach((m) => this.appendMessage(m))
    } catch { /* ignore */ }
  }

  private appendMessage(msg: Message): void {
    if (!this.msgList) return
    const cls = msg.senderType === 'visitor' ? '_ck_visitor' : msg.senderType === 'bot' ? '_ck_bot' : '_ck_operator'
    const div = document.createElement('div')
    div.className = `_ck_msg ${cls}`
    div.innerHTML = escapeHtml(msg.content)
    this.msgList.appendChild(div)
    this.msgList.scrollTop = this.msgList.scrollHeight
  }

  private async sendMessage(content: string): Promise<void> {
    // Optimistic UI
    this.appendMessage({
      id: Date.now().toString(),
      conversationId: this.conversationId ?? '',
      senderType: 'visitor',
      content,
      createdAt: new Date().toISOString(),
    })

    try {
      const r = await fetch(`${this.base}/api/widget/message`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-api-key': this.cfg.apiKey },
        body: JSON.stringify({
          content,
          visitorName: this.visitorName,
          visitorEmail: this.visitorEmail,
          conversationId: this.conversationId,
        }),
      })

      const data = await r.json() as { conversationId: string; botReply?: Message | null }

      if (!this.conversationId && data.conversationId) {
        this.conversationId = data.conversationId
        this.save()
        this.startSSE()
      }

      if (data.botReply) {
        this.appendMessage(data.botReply)
      }
    } catch { /* ignore */ }
  }

  private startSSE(): void {
    if (!this.conversationId || this.sse) return

    const connect = () => {
      this.sse = new EventSource(`${this.base}/api/widget/stream/${this.conversationId}`)

      this.sse.onmessage = (e) => {
        try {
          const payload = JSON.parse(e.data as string) as { type: string; data: Message }
          if (payload.type === 'message' && payload.data.senderType !== 'visitor') {
            this.appendMessage(payload.data)
            if (!this.isOpen) {
              this.unread++
              this.updateBadge()
            }
          }
        } catch { /* ignore */ }
      }

      this.sse.onopen = () => { this.sseBackoff = 1000 }

      this.sse.onerror = () => {
        this.sse?.close()
        this.sse = null
        const delay = Math.min(this.sseBackoff, 30000)
        this.sseBackoff = Math.min(this.sseBackoff * 2, 30000)
        setTimeout(connect, delay)
      }
    }

    connect()
  }

  private updateBadge(): void {
    const badge = this.btn.querySelector('#_ck_badge') as HTMLElement
    if (this.unread > 0) {
      badge.textContent = this.unread.toString()
      badge.style.display = 'block'
    } else {
      badge.style.display = 'none'
    }
  }

  private toggle(): void {
    this.isOpen = !this.isOpen
    this.win.style.display = this.isOpen ? 'flex' : 'none'
    if (this.isOpen) {
      this.unread = 0
      this.updateBadge()
    }
  }
}

const widget = new ChatKitWidget()

const ChatKit = {
  init(config: Config): void {
    void widget.init(config)
  },
}

// Auto-init via script tag attributes
function autoInit(): void {
  const script = document.currentScript as HTMLScriptElement | null ??
    document.querySelector('script[data-api-key]') as HTMLScriptElement | null
  if (script) {
    const apiKey = script.getAttribute('data-api-key')
    const workspaceId = script.getAttribute('data-workspace')
    const baseUrl = script.getAttribute('data-base-url') ?? undefined
    if (apiKey && workspaceId) {
      ChatKit.init({ apiKey, workspaceId, baseUrl })
    }
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', autoInit)
} else {
  autoInit()
}

export default ChatKit
