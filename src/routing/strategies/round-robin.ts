import type { Task } from '../../core/types.js'
import type { BaseAgent } from '../../agents/base.js'
import { RoutingError } from '../../core/errors.js'

const counters = new Map<string, number>()

export function roundRobin(agents: BaseAgent[], task: Task, swarmId = 'default'): BaseAgent {
  const idle = agents.filter(a => a.getStatus() === 'idle')
  if (idle.length === 0) throw new RoutingError('No idle agents available', { taskId: task.id })

  const count = counters.get(swarmId) ?? 0
  const agent = idle[count % idle.length]!
  counters.set(swarmId, count + 1)
  return agent
}

export function resetCounter(swarmId = 'default'): void {
  counters.delete(swarmId)
}
