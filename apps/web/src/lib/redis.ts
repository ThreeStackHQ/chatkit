import Redis from 'ioredis'

let _publisher: Redis | null = null
let _subscriber: Redis | null = null

export function getPublisher(): Redis {
  if (!_publisher) {
    _publisher = new Redis(process.env.REDIS_URL!, {
      maxRetriesPerRequest: 3,
      lazyConnect: true,
    })
  }
  return _publisher
}

export function getSubscriber(): Redis {
  if (!_subscriber) {
    _subscriber = new Redis(process.env.REDIS_URL!, {
      maxRetriesPerRequest: null,
      lazyConnect: true,
    })
  }
  return _subscriber
}

export async function publish(channel: string, message: unknown): Promise<void> {
  const pub = getPublisher()
  await pub.publish(channel, JSON.stringify(message))
}
