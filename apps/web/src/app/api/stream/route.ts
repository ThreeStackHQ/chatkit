import { NextRequest } from 'next/server'
import { auth } from '@/lib/auth'
import Redis from 'ioredis'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.user) {
    return new Response('Unauthorized', { status: 401 })
  }

  const workspaceId = session.user.workspaceId
  const channel = `chat:${workspaceId}`

  const encoder = new TextEncoder()
  let subscriber: Redis | null = null

  const stream = new ReadableStream({
    async start(controller) {
      subscriber = new Redis(process.env.REDIS_URL!, {
        maxRetriesPerRequest: null,
        lazyConnect: true,
      })

      await subscriber.subscribe(channel)

      subscriber.on('message', (_ch: string, message: string) => {
        controller.enqueue(encoder.encode(`data: ${message}\n\n`))
      })

      const ping = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(': ping\n\n'))
        } catch {
          clearInterval(ping)
        }
      }, 20000)

      req.signal.addEventListener('abort', () => {
        clearInterval(ping)
        subscriber?.disconnect()
        controller.close()
      })
    },
    cancel() {
      subscriber?.disconnect()
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    },
  })
}
