import { randomUUID } from 'node:crypto'
import { MagneticEventBus } from '../core/events.js'
import { createLogger } from '../core/logger.js'
import type { Message } from '../core/types.js'

const logger = createLogger('swarm:message-bus')

export class MessageBus {
  private bus = new MagneticEventBus()

  send(from: string, to: string | 'broadcast', topic: string, payload: unknown): Message {
    const message: Message = {
      id: randomUUID(),
      from,
      to,
      topic,
      payload,
      timestamp: new Date(),
    }

    const channel = to === 'broadcast' ? `msg.broadcast.${topic}` : `msg.${to}.${topic}`
    this.bus.emit(channel as never, message as never)
    logger.debug(`Message sent: ${from} -> ${to} [${topic}]`)
    return message
  }

  subscribe(agentId: string, topic: string, handler: (msg: Message) => void): void {
    this.bus.on(`msg.${agentId}.${topic}` as never, handler as never)
    this.bus.on(`msg.broadcast.${topic}` as never, handler as never)
  }

  unsubscribe(agentId: string, topic: string): void {
    this.bus.removeAllListeners(`msg.${agentId}.${topic}`)
    this.bus.removeAllListeners(`msg.broadcast.${topic}`)
  }
}
