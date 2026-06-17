import EventEmitter2 from 'eventemitter2'
import type { Task, AgentResult, Message } from './types.js'

export interface AgentEvents {
  'agent:started': { agentId: string; taskId: string }
  'agent:completed': { agentId: string; result: AgentResult }
  'agent:failed': { agentId: string; taskId: string; error: Error }
  'agent:idle': { agentId: string }
}

export interface SwarmEvents {
  'swarm:started': { swarmId: string }
  'swarm:stopped': { swarmId: string }
  'swarm:task:queued': { swarmId: string; task: Task }
  'swarm:task:routed': { swarmId: string; taskId: string; agentId: string }
}

export interface MessageEvents {
  'message:sent': Message
  'message:received': Message
}

export type MagneticEventMap = AgentEvents & SwarmEvents & MessageEvents

export class MagneticEventBus extends EventEmitter2 {
  constructor() {
    super({ wildcard: true, delimiter: ':', maxListeners: 50 })
  }

  emit<K extends keyof MagneticEventMap>(
    event: K,
    payload: MagneticEventMap[K],
  ): boolean {
    return super.emit(event as string, payload)
  }

  on<K extends keyof MagneticEventMap>(
    event: K,
    listener: (payload: MagneticEventMap[K]) => void,
  ): this {
    super.on(event as string, listener as (...args: unknown[]) => void)
    return this
  }

  once<K extends keyof MagneticEventMap>(
    event: K,
    listener: (payload: MagneticEventMap[K]) => void,
  ): this {
    super.once(event as string, listener as (...args: unknown[]) => void)
    return this
  }
}

export const globalEventBus = new MagneticEventBus()
