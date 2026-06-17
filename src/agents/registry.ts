import { createLogger } from '../core/logger.js'
import { ConfigError } from '../core/errors.js'
import type { Task, AgentCapability } from '../core/types.js'
import type { BaseAgent } from './base.js'

const logger = createLogger('agent:registry')

export class AgentRegistry {
  private agents = new Map<string, BaseAgent>()

  register(agent: BaseAgent): void {
    this.agents.set(agent.id, agent)
    logger.info(`Agent registered: ${agent.type} (${agent.id.slice(0, 8)})`)
  }

  get(id: string): BaseAgent {
    const agent = this.agents.get(id)
    if (!agent) throw new ConfigError(`Agent not found: ${id}`)
    return agent
  }

  findByCapability(capability: AgentCapability): BaseAgent[] {
    return [...this.agents.values()].filter(a =>
      a.getCapabilities().includes(capability),
    )
  }

  findForTask(task: Task): BaseAgent[] {
    return [...this.agents.values()].filter(a => a.canHandle(task))
  }

  listIdle(): BaseAgent[] {
    return [...this.agents.values()].filter(a => a.getStatus() === 'idle')
  }

  list(): BaseAgent[] {
    return [...this.agents.values()]
  }

  unregister(id: string): boolean {
    return this.agents.delete(id)
  }
}

export const globalAgentRegistry = new AgentRegistry()
