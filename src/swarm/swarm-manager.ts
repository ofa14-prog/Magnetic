import { randomUUID } from 'node:crypto'
import { createLogger } from '../core/logger.js'
import { SwarmError } from '../core/errors.js'
import { globalEventBus } from '../core/events.js'
import { SwarmContext } from './context.js'
import { MessageBus } from './message-bus.js'
import { TaskQueue } from './task-queue.js'
import type { Task, SwarmConfig, AgentResult } from '../core/types.js'
import type { AgentRegistry } from '../agents/registry.js'

const logger = createLogger('swarm:manager')

export type SwarmStatus = 'idle' | 'running' | 'stopped' | 'error'

export class SwarmManager {
  readonly id: string
  private status: SwarmStatus = 'idle'
  private context: SwarmContext
  private queue: TaskQueue
  private bus: MessageBus
  private registry: AgentRegistry

  constructor(config: SwarmConfig, registry: AgentRegistry) {
    this.id = config.id ?? randomUUID()
    this.registry = registry
    this.context = new SwarmContext(this.id)
    this.queue = new TaskQueue()
    this.bus = new MessageBus()
  }

  getStatus(): SwarmStatus {
    return this.status
  }

  async start(): Promise<void> {
    if (this.status === 'running') throw new SwarmError('Swarm already running', { swarmId: this.id })
    this.status = 'running'
    globalEventBus.emit('swarm:started', { swarmId: this.id })
    logger.info(`Swarm started: ${this.id}`)
  }

  stop(): void {
    this.status = 'stopped'
    globalEventBus.emit('swarm:stopped', { swarmId: this.id })
    logger.info(`Swarm stopped: ${this.id}`)
  }

  submitTask(task: Task): void {
    if (this.status !== 'running') throw new SwarmError('Swarm not running', { swarmId: this.id })
    this.context.addTask(task)
    this.queue.enqueue(task)
    globalEventBus.emit('swarm:task:queued', { swarmId: this.id, task })
    logger.info(`Task queued: ${task.id}`)
  }

  async processNext(): Promise<AgentResult | null> {
    const task = this.queue.dequeue()
    if (!task) return null

    const candidates = this.registry.findForTask(task)
    const idleAgents = candidates.filter(a => a.getStatus() === 'idle')

    if (idleAgents.length === 0) {
      this.queue.enqueue(task)
      logger.warn(`No idle agents for task ${task.id}, re-queued`)
      return null
    }

    const agent = idleAgents[0]!
    this.context.assignTask(task.id, agent.id)
    globalEventBus.emit('swarm:task:routed', { swarmId: this.id, taskId: task.id, agentId: agent.id })
    logger.info(`Task ${task.id} routed to agent ${agent.id}`)

    const result = await agent.execute(task)
    this.context.recordResult(task.id, result)
    return result
  }

  async runAll(): Promise<AgentResult[]> {
    const results: AgentResult[] = []
    while (!this.queue.isEmpty()) {
      const result = await this.processNext()
      if (result) results.push(result)
    }
    return results
  }

  getSummary() {
    return this.context.summary()
  }

  getResults(): AgentResult[] {
    return this.context.getCompletedResults()
  }

  getMessageBus(): MessageBus {
    return this.bus
  }
}
